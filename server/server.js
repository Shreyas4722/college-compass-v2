import mongoose from 'mongoose'
import { createApp } from './src/app.js'
import { config } from './src/config.js'
import { connectOrExit } from './src/lib/connect.js'
import { seedPlacesIfEmpty, syncUniversityData } from './src/lib/seed.js'

await connectOrExit(config.mongoUri)
const places = await seedPlacesIfEmpty()
if (places) console.log(`Empty database: added ${places} places`)
const synced = await syncUniversityData()
if (synced) console.log(`Updated university data: ${synced.faculty} people and ${synced.schools} schools`)
if (!config.adminToken) console.warn('ADMIN_TOKEN is not set, so editing is disabled')

const server = createApp().listen(config.port, () => console.log(`API listening on port ${config.port}`))

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(async () => {
    await mongoose.disconnect()
    process.exit(0)
  }))
}
