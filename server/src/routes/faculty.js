import { Router } from 'express'
import { z } from 'zod'
import FacultyMember from '../models/FacultyMember.js'
import Place from '../models/Place.js'
import { requireAdmin } from '../lib/auth.js'
import { escapeRegex, HttpError, slugify } from '../lib/http.js'

const text = (max) => z.string().trim().max(max)
const fields = z
  .object({
    name: text(120).min(2),
    role: text(300),
    group: text(80),
    schools: z.array(text(80)).max(5),
    bio: z.array(text(5000)).max(30),
    degree: text(200),
    university: text(200),
    photoUrl: z.url({ protocol: /^https$/ }),
    email: z.email(),
    officeHours: text(200),
    placeSlug: text(120),
    room: text(40),
  })
  .strict()
const createBody = fields.partial().required({ name: true })
const query = z.object({ q: text(100).optional(), school: text(80).optional() })
const view = '-_id -__v -createdAt -updatedAt -source'
// The list leaves out the long parts, which only a person's own page needs.
const listView = `${view} -bio -sections`

async function checkPlace(body) {
  if (body.placeSlug && !(await Place.exists({ slug: body.placeSlug }))) {
    throw new HttpError(400, `No place called "${body.placeSlug}"`)
  }
  return body
}

export default Router()
  .get('/', async (req, res) => {
    const { q, school } = query.parse(req.query)
    const filter = {}
    if (school) filter.schools = school
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i')
      filter.$or = [{ name: rx }, { role: rx }, { degree: rx }, { university: rx }]
    }
    res.json(await FacultyMember.find(filter).select(listView).sort('name').lean())
  })
  .get('/:slug', async (req, res) => {
    const member = await FacultyMember.findOne({ slug: req.params.slug }).select(view).lean()
    if (!member) throw new HttpError(404, 'Faculty member not found')
    res.json(member)
  })
  .post('/', requireAdmin, async (req, res) => {
    const body = await checkPlace(createBody.parse(req.body))
    const member = await FacultyMember.create({ ...body, slug: slugify(body.name), source: 'manual' })
    res.status(201).json(await FacultyMember.findById(member._id).select(view).lean())
  })
  .patch('/:slug', requireAdmin, async (req, res) => {
    const body = await checkPlace(fields.partial().parse(req.body))
    const member = await FacultyMember.findOneAndUpdate({ slug: req.params.slug }, { $set: body }, {
      returnDocument: 'after', runValidators: true,
    }).select(view).lean()
    if (!member) throw new HttpError(404, 'Faculty member not found')
    res.json(member)
  })
  .delete('/:slug', requireAdmin, async (req, res) => {
    const gone = await FacultyMember.findOneAndDelete({ slug: req.params.slug })
    if (!gone) throw new HttpError(404, 'Faculty member not found')
    res.status(204).end()
  })
