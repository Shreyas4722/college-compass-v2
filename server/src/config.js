import 'dotenv/config'

const list = (value) => (value || '').split(',').map((s) => s.trim()).filter(Boolean)

export const config = {
  port: Number(process.env.PORT) || 5001, // not 5000: AirPlay uses it on macOS
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/college_compass',
  // Writes stay disabled until this is set. See middleware in lib/auth.js.
  adminToken: process.env.ADMIN_TOKEN || '',
  corsOrigins: process.env.CORS_ORIGINS
    ? list(process.env.CORS_ORIGINS)
    : ['https://college-compass-one.vercel.app', 'http://localhost:3000'],
}

// Alliance University Central Campus, Chikkahagade Cross, Anekal.
export const CAMPUS = { lat: 12.729394, lng: 77.7093, maxRadiusM: 1000 }
