import express from 'express'
import mongoose from 'mongoose'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import { rateLimit } from 'express-rate-limit'
import { config } from './config.js'
import placeRoutes from './routes/places.js'
import facultyRoutes from './routes/faculty.js'
import schoolRoutes from './routes/schools.js'
import { navigationRoutes } from './routes/navigation.js'
import { requireAdmin } from './lib/auth.js'
import { errorHandler, HttpError } from './lib/http.js'

export function createApp({ router } = {}) {
  const app = express()
  app.set('trust proxy', 1) // Render terminates TLS in front of us
  app.use(helmet(), compression(), cors({ origin: config.corsOrigins }), express.json({ limit: '50kb' }))

  // Before the limiter, so uptime checks are never throttled.
  app.get('/api/health', (_req, res) => {
    const ok = mongoose.connection.readyState === 1
    res.status(ok ? 200 : 503).json({ status: ok ? 'ok' : 'database unavailable' })
  })

  // Traffic through the Vercel rewrite can share an address, so reads are generous.
  app.use('/api', rateLimit({ windowMs: 60_000, limit: 600, standardHeaders: true, legacyHeaders: false }))
  app.use('/api', rateLimit({
    windowMs: 60_000, limit: 60, standardHeaders: true, legacyHeaders: false,
    skip: (req) => ['GET', 'HEAD', 'OPTIONS'].includes(req.method),
  }))

  app.get('/api/admin/check', requireAdmin, (_req, res) => res.json({ ok: true }))
  app.use('/api/places', placeRoutes)
  app.use('/api/faculty', facultyRoutes)
  app.use('/api/schools', schoolRoutes)
  app.use('/api', navigationRoutes(router))
  app.use(() => { throw new HttpError(404, 'Not found') })
  app.use(errorHandler)
  return app
}
