import { ZodError } from 'zod'

export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    const details = err.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
    return res.status(400).json({ error: 'Invalid request', details })
  }
  if (err.code === 11000) return res.status(409).json({ error: 'That slug already exists' })
  const status = err.status || 500
  if (status >= 500 && !(err instanceof HttpError)) console.error(err)
  res.status(status).json({ error: status === 500 ? 'Something went wrong' : err.message })
}

export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
export const slugify = (s) =>
  s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
