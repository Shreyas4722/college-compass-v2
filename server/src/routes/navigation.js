import { Router } from 'express'
import { z } from 'zod'
import Place from '../models/Place.js'
import { CAMPUS } from '../config.js'
import { campusMap, router as defaultRouter } from '../lib/campusData.js'
import { HttpError } from '../lib/http.js'

const endpoint = z.string().trim().min(1).max(120)
const query = z.object({ from: endpoint, to: endpoint })
const COORDS = /^(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/

async function resolve(value) {
  const m = value.match(COORDS)
  if (m) return { lat: Number(m[1]), lng: Number(m[2]), name: 'your location' }
  const place = await Place.findOne({ slug: value }).lean()
  if (!place) throw new HttpError(404, `No place called "${value}"`)
  if (!place.position) throw new HttpError(422, `${place.name} has not been pinned on the map yet`)
  return { lat: place.position.lat, lng: place.position.lng, name: place.name, slug: place.slug, onCampus: true }
}

export const navigationRoutes = (router = defaultRouter) =>
  Router()
    .get('/map', (_req, res) => {
      res.set('Cache-Control', 'public, max-age=3600')
      res.json({ centre: { lat: CAMPUS.lat, lng: CAMPUS.lng }, features: campusMap })
    })
    // from/to accept a place slug or "lat,lng". Coordinates are never stored.
    .get('/route', async (req, res) => {
      const q = query.parse(req.query)
      if (q.from === q.to) throw new HttpError(400, 'Start and destination are the same')
      const [from, to] = await Promise.all([resolve(q.from), resolve(q.to)])
      const route = router.findRoute(from, to)
      if (!route) throw new HttpError(422, 'No walking route found: one end is too far from the mapped campus paths')
      for (const end of [from, to]) delete end.onCampus
      res.json({ from, to, ...route })
    })
