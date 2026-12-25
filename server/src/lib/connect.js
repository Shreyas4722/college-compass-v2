import mongoose from 'mongoose'

/** The server part of a connection string. Never includes the username or password. */
export function hostOf(uri) {
  const rest = uri.replace(/^mongodb(\+srv)?:\/\//, '')
  return rest.slice(rest.lastIndexOf('@') + 1).split(/[/?]/)[0] || 'unknown'
}

/** What is wrong with the MONGODB_URI setting, or null if it looks usable. */
export function uriProblem(uri, { hosted = false } = {}) {
  if (!uri) return hosted ? 'MONGODB_URI is not set. Add it under Environment, spelled exactly like that.' : null
  if (!/^mongodb(\+srv)?:\/\//.test(uri)) return 'MONGODB_URI must start with mongodb:// or mongodb+srv://, with no quotes or spaces before it.'
  if (/<[^>]*>/.test(uri)) return 'MONGODB_URI still has a <placeholder> in it. Replace it, including the < and >.'
  if (hosted && /^(localhost|127\.|\[::1\])/.test(hostOf(uri))) return 'MONGODB_URI points to localhost, which does not exist on a hosted server. Use the Atlas string.'
  return null
}

const HINTS = [
  [/auth/i, 'The username or password in MONGODB_URI is wrong.'],
  [/ENOTFOUND|ENODATA|querySrv/i, 'The server name in MONGODB_URI is wrong, or the cluster was deleted.'],
  [/whitelist|access list|Could not connect to any servers|timed out/i, 'Check that Atlas allows 0.0.0.0/0 and that the cluster is running, not paused.'],
]

/** Connects, or prints one readable reason and exits. */
export async function connectOrExit(uri) {
  const problem = uriProblem(process.env.MONGODB_URI, { hosted: Boolean(process.env.RENDER) })
  if (problem) {
    console.error(`DATABASE SETTING: ${problem}`)
    process.exit(1)
  }
  console.log(`Connecting to the database at ${hostOf(uri)}`)
  try {
    await mongoose.connect(uri)
  } catch (err) {
    const hint = HINTS.find(([pattern]) => pattern.test(err.message))?.[1]
    console.error(`DATABASE ERROR: ${err.message}${hint ? `\n${hint}` : ''}`)
    process.exit(1)
  }
}
