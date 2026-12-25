import test, { after, before, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import request from 'supertest'

process.env.ADMIN_TOKEN = 'test-token'
const uri = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/college_compass_test'

const { createApp } = await import('../src/app.js')
const { createRouter } = await import('../src/lib/routing.js')
const { seed, seedPlacesIfEmpty, syncUniversityData } = await import('../src/lib/seed.js')
const { default: Place } = await import('../src/models/Place.js')
const { default: FacultyMember } = await import('../src/models/FacultyMember.js')
const { campusBoundary, router: campusRouter, seedFaculty, seedPlaces, seedSchools } = await import('../src/lib/campusData.js')
const { distanceToRing, isInside } = await import('../src/lib/geo.js')
const { gridNetwork } = await import('./fixtures.js')

const api = request(createApp({ router: createRouter(gridNetwork) }))
const admin = (r) => r.set('Authorization', 'Bearer test-token')
const pin = (slug, lat, lng) => admin(api.patch(`/api/places/${slug}`)).send({ position: { lat, lng } })

before(() => mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 }))
after(async () => {
  await mongoose.connection.dropDatabase()
  await mongoose.disconnect()
})
beforeEach(async () => {
  await Place.deleteMany({})
  await FacultyMember.deleteMany({})
  await seed()
})

test('lists, filters and searches places', async () => {
  const all = await api.get('/api/places').expect(200)
  assert.equal(all.body.length, seedPlaces.length)
  const food = await api.get('/api/places?category=dining&q=nescafe').expect(200)
  assert.deepEqual(food.body.map((p) => p.slug), ['nescafe'])
  const moot = await api.get('/api/places?q=moot').expect(200)
  assert.equal(moot.body[0].building, 'Learning Centre 1')
  await api.get('/api/places?category=nope').expect(400)
  await api.get('/api/places?q=(((').expect(200)
})

test('lists people without their long profiles, and filters by school', async () => {
  const all = await api.get('/api/faculty').expect(200)
  assert.equal(all.body.length, seedFaculty.length)
  assert.ok(all.body.every((f) => !f.bio && !f.sections))
  const law = await api.get('/api/faculty?school=law').expect(200)
  assert.ok(law.body.length && law.body.every((f) => f.schools.includes('law')))
  const person = await api.get('/api/faculty/dr-anirudh-sridhar').expect(200)
  assert.ok(person.body.bio.length)
})

test('schools have their departments and a count of people', async () => {
  const all = await api.get('/api/schools').expect(200)
  assert.equal(all.body.length, seedSchools.length)
  const law = all.body.find((s) => s.slug === 'law')
  assert.equal(law.people, seedFaculty.filter((f) => f.schools.includes('law')).length)
  const detail = await api.get('/api/schools/law').expect(200)
  assert.ok(detail.body.departments.length && detail.body.departments.every((d) => d.about.length))
  await api.get('/api/schools/nope').expect(404)
})

test('every school on the map and every person points at something that exists', () => {
  const places = new Set(seedPlaces.map((p) => p.slug))
  const schools = new Set(seedSchools.map((s) => s.slug))
  assert.deepEqual(seedSchools.filter((s) => s.placeSlug && !places.has(s.placeSlug)), [])
  assert.deepEqual(seedFaculty.filter((f) => f.schools.some((s) => !schools.has(s))), [])
})

test('a new version of the university data replaces the old one, but keeps what was added by hand', async () => {
  await admin(api.post('/api/faculty')).send({ name: 'Added By Hand' }).expect(201)
  await admin(api.patch('/api/faculty/dr-anirudh-sridhar')).send({ placeSlug: 'library', room: '12' }).expect(200)
  // What an earlier version of the app stored.
  await FacultyMember.collection.insertOne({ slug: 'left-long-ago', name: 'Left', role: 'Professor', department: 'Law' })
  await FacultyMember.collection.updateOne({ slug: 'dr-anirudh-sridhar' }, { $set: { department: 'Liberal Arts' }, $unset: { source: 1 } })

  assert.equal(await syncUniversityData(), null, 'the same version is not loaded twice')
  await syncUniversityData({ force: true })
  await api.get('/api/faculty/left-long-ago').expect(404)
  await api.get('/api/faculty/added-by-hand').expect(200)
  const kept = await FacultyMember.collection.findOne({ slug: 'dr-anirudh-sridhar' })
  assert.deepEqual([kept.placeSlug, kept.room, kept.department], ['library', '12', undefined])
})

test('writes need the admin token', async () => {
  const body = { name: 'New Lab', category: 'academic' }
  await api.post('/api/places').send(body).expect(401)
  await api.post('/api/places').set('Authorization', 'Bearer wrong').send(body).expect(401)
  await api.delete('/api/faculty/dr-anirudh-sridhar').expect(401)
  await admin(api.post('/api/places')).send(body).expect(201)
  await admin(api.post('/api/places')).send(body).expect(409)
})

test('writes are validated', async () => {
  await admin(api.post('/api/places')).send({ name: 'X' }).expect(400)
  await pin('library', 28.6, 77.2).expect(400) // Delhi
  await admin(api.patch('/api/places/library')).send({ $set: { name: 'x' } }).expect(400)
  await admin(api.patch('/api/faculty/dr-anirudh-sridhar')).send({ placeSlug: 'nowhere' }).expect(400)
})

test('pinned places can be routed between, and unpinned ones say why not', async () => {
  await Place.updateMany({}, { $unset: { position: 1 } })
  const blocked = await api.get('/api/route?from=main-gate&to=library').expect(422)
  assert.match(blocked.body.error, /not been pinned/)
  await pin('main-gate', 12.73, 77.709).expect(200)
  const saved = await pin('library', 12.731, 77.71).expect(200)
  assert.equal(saved.body.position.source, 'survey')
  const r = await api.get('/api/route?from=main-gate&to=library').expect(200)
  assert.equal(r.body.steps.at(-1).text, 'Arrive at Central Library')
  await api.get('/api/route?from=12.7301,77.7091&to=library').expect(200)
  await api.get('/api/route?from=library&to=library').expect(400)
  await api.get('/api/route?from=nowhere&to=library').expect(404)
})

test('re-seeding keeps hand-placed pins and does not duplicate', async () => {
  await pin('library', 12.731, 77.71).expect(200)
  await seed()
  assert.equal((await Place.findOne({ slug: 'library' })).position.lat, 12.731)
  assert.equal(await Place.countDocuments(), seedPlaces.length)
  assert.equal(await seedPlacesIfEmpty(), null)
})

test('moving a building moves the schools inside it', async () => {
  await pin('learning-centre-2', 12.7318, 77.7083).expect(200)
  assert.equal((await Place.findOne({ slug: 'school-of-design' })).position.lat, 12.7318)
  assert.notEqual((await Place.findOne({ slug: 'school-of-law' })).position.lat, 12.7318)
})

test('unknown routes return JSON 404', async () => {
  const r = await api.get('/api/nope').expect(404)
  assert.equal(r.body.error, 'Not found')
})

test('every pinned seed place can be reached from the main gate on the real network', () => {
  const pinned = seedPlaces.filter((p) => p.position)
  const gate = pinned.find((p) => p.slug === 'main-gate')
  assert.ok(pinned.length >= 4)
  assert.ok(seedPlaces.every((p) => !p.building || seedPlaces.some((b) => b.name === p.building)), 'unknown building')
  for (const p of pinned.filter((x) => x !== gate)) {
    const r = campusRouter.findRoute(gate.position, p.position)
    assert.ok(r && r.distanceM < 2000, `${p.name}: ${r?.distanceM}`)
  }
})

test('no walk between two campus places leaves campus', () => {
  const pinned = seedPlaces.filter((p) => p.position && !p.building)
  for (const a of pinned) {
    for (const b of pinned.filter((p) => p !== a)) {
      const r = campusRouter.findRoute(a.position, b.position)
      assert.ok(r, `${a.name} to ${b.name}: no route`)
      const outside = r.path.filter(([lat, lng]) => !isInside({ lat, lng }, campusBoundary))
      assert.equal(outside.length, 0, `${a.name} to ${b.name} goes outside`)
    }
  }
})

test('a walk from outside comes in along a road, not through the wall', () => {
  const court = seedPlaces.find((p) => p.slug === 'basketball-court').position
  const nextDoor = { lat: 12.7288, lng: 77.7070 } // in the housing layout beside the court
  assert.ok(!isInside(nextDoor, campusBoundary) && distanceToRing(nextDoor, campusBoundary) > 15)
  const r = campusRouter.findRoute(nextDoor, court)
  assert.ok(r.steps.some((s) => s.text.includes('Alliance University Service Road')), JSON.stringify(r.steps))
  const [lat, lng] = r.path.at(-1)
  assert.ok(isInside({ lat, lng }, campusBoundary))
})
