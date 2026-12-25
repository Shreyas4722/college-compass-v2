import { createHash, timingSafeEqual } from 'node:crypto'
import { config } from '../config.js'
import { HttpError } from './http.js'

const digest = (s) => createHash('sha256').update(s).digest()

export function requireAdmin(req, _res, next) {
  if (!config.adminToken) {
    throw new HttpError(503, 'Editing is disabled: ADMIN_TOKEN is not set on the server')
  }
  const [scheme, token] = (req.get('authorization') || '').split(' ')
  if (scheme !== 'Bearer' || !token || !timingSafeEqual(digest(token), digest(config.adminToken))) {
    throw new HttpError(401, 'Invalid or missing admin token')
  }
  next()
}
