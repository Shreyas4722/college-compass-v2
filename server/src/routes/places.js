import { Router } from 'express'
import { z } from 'zod'
import Place, { CATEGORIES } from '../models/Place.js'
import { CAMPUS } from '../config.js'
import { requireAdmin } from '../lib/auth.js'
import { distance } from '../lib/geo.js'
import { escapeRegex, HttpError, slugify } from '../lib/http.js'

const position = z
  .object({ lat: z.number(), lng: z.number() })
  .strict()
  .refine((p) => distance(p, CAMPUS) <= CAMPUS.maxRadiusM, 'Position is not on campus')

const fields = z
  .object({
    name: z.string().trim().min(2).max(120),
    aliases: z.array(z.string().trim().min(1).max(80)).max(20),
    category: z.enum(CATEGORIES),
    building: z.string().trim().max(120),
    floor: z.string().trim().max(60),
    description: z.string().trim().max(1000),
    tourUrl: z.url({ protocol: /^https$/ }),
    position: position.nullable(),
  })
  .strict()
const createBody = fields.partial().required({ name: true, category: true })
const query = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.enum(CATEGORIES).optional(),
})

const view = '-_id -__v -createdAt'
const surveyed = ({ position: p, ...rest }) => ({
  set: { ...rest, ...(p && { position: { ...p, source: 'survey' } }) },
  clear: p === null,
})

export default Router()
  .get('/', async (req, res) => {
    const { q, category } = query.parse(req.query)
    const filter = {}
    if (category) filter.category = category
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i')
      filter.$or = [{ name: rx }, { aliases: rx }, { building: rx }, { description: rx }]
    }
    res.json(await Place.find(filter).select(view).sort('name').lean())
  })
  .get('/:slug', async (req, res) => {
    const place = await Place.findOne({ slug: req.params.slug }).select(view).lean()
    if (!place) throw new HttpError(404, 'Place not found')
    res.json(place)
  })
  .post('/', requireAdmin, async (req, res) => {
    const { set } = surveyed(createBody.parse(req.body))
    const place = await Place.create({ ...set, slug: slugify(set.name) })
    res.status(201).json(await Place.findById(place._id).select(view).lean())
  })
  .patch('/:slug', requireAdmin, async (req, res) => {
    const { set, clear } = surveyed(fields.partial().parse(req.body))
    const place = await Place.findOneAndUpdate(
      { slug: req.params.slug },
      { $set: set, ...(clear && { $unset: { position: 1 } }) },
      { returnDocument: 'after', runValidators: true },
    ).select(view).lean()
    if (!place) throw new HttpError(404, 'Place not found')
    // Places inside a building, such as schools, move with it.
    if (set.position) await Place.updateMany({ building: place.name }, { $set: { position: set.position } })
    res.json(place)
  })
  .delete('/:slug', requireAdmin, async (req, res) => {
    const gone = await Place.findOneAndDelete({ slug: req.params.slug })
    if (!gone) throw new HttpError(404, 'Place not found')
    res.status(204).end()
  })
