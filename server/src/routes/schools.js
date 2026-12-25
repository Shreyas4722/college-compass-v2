import { Router } from 'express'
import School from '../models/School.js'
import FacultyMember from '../models/FacultyMember.js'
import { HttpError } from '../lib/http.js'

export default Router()
  .get('/', async (_req, res) => {
    const [schools, counts] = await Promise.all([
      School.find().sort('order').select('-_id slug name placeSlug photoUrl about head.name head.title head.photoUrl departments.name departments.slug departments.programs.name').lean(),
      FacultyMember.aggregate([{ $unwind: '$schools' }, { $group: { _id: '$schools', n: { $sum: 1 } } }]),
    ])
    const people = Object.fromEntries(counts.map((c) => [c._id, c.n]))
    res.json(schools.map(({ about, departments = [], ...school }) => ({
      ...school,
      summary: about?.[0],
      people: people[school.slug] || 0,
      departments: departments.map(({ slug, name }) => ({ slug, name })),
      programs: departments.reduce((n, d) => n + (d.programs?.length || 0), 0),
    })))
  })
  .get('/:slug', async (req, res) => {
    const school = await School.findOne({ slug: req.params.slug }).select('-_id -__v -order').lean()
    if (!school) throw new HttpError(404, 'School not found')
    res.json(school)
  })
