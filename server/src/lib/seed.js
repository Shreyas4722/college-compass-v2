import { createHash } from 'node:crypto'
import mongoose from 'mongoose'
import Place from '../models/Place.js'
import FacultyMember from '../models/FacultyMember.js'
import School from '../models/School.js'
import { seedFaculty, seedPlaces, seedSchools } from './campusData.js'

/**
 * Upserts by slug, and deletes nothing. Pins set by hand in the admin page
 * ("survey") win over the ones in the seed file.
 */
export async function seedPlacesData() {
  const surveyed = new Set(await Place.distinct('slug', { 'position.source': 'survey' }))
  await Place.bulkWrite(seedPlaces.map(({ position, ...place }) => ({
    updateOne: {
      filter: { slug: place.slug },
      update: { $set: { ...place, ...(position && !surveyed.has(place.slug) && { position }) } },
      upsert: true,
    },
  })))
  return seedPlaces.length
}

export const seedPlacesIfEmpty = async () => ((await Place.estimatedDocumentCount()) ? null : seedPlacesData())

const SITE_FIELDS = ['name', 'role', 'group', 'schools', 'degree', 'university', 'photoUrl', 'bio', 'sections', 'profileUrl']
const version = createHash('sha256').update(JSON.stringify([seedFaculty, seedSchools])).digest('hex')
const meta = () => mongoose.connection.collection('data_versions')

/**
 * Brings people and schools in line with the files from the university website, if the files
 * have changed since last time. People who have left the site are removed. Anyone added through
 * the API is kept, and so are offices, rooms, office hours and emails added to anyone.
 */
export async function syncUniversityData({ force = false } = {}) {
  if (!force && (await meta().findOne({ _id: 'university' }))?.version === version) return null
  if (!seedFaculty.length) return null

  const manual = new Set(await FacultyMember.distinct('slug', { source: 'manual' }))
  await FacultyMember.bulkWrite(seedFaculty.filter((p) => !manual.has(p.slug)).map((person) => {
    const gone = SITE_FIELDS.filter((f) => person[f] === undefined)
    return {
      updateOne: {
        filter: { slug: person.slug },
        update: {
          $set: { ...person, source: 'website' },
          $unset: Object.fromEntries([...gone, 'department'].map((f) => [f, 1])),
        },
        upsert: true,
      },
    }
  }), { strict: false }) // "department" is from an earlier version and no longer in the schema
  await FacultyMember.deleteMany({ source: { $ne: 'manual' }, slug: { $nin: seedFaculty.map((p) => p.slug) } })

  await School.bulkWrite(seedSchools.map((school, order) => ({
    replaceOne: { filter: { slug: school.slug }, replacement: { ...school, order }, upsert: true },
  })))
  await School.deleteMany({ slug: { $nin: seedSchools.map((s) => s.slug) } })
  await meta().updateOne({ _id: 'university' }, { $set: { version } }, { upsert: true })
  return { faculty: seedFaculty.length, schools: seedSchools.length }
}

export async function seed() {
  return { places: await seedPlacesData(), ...(await syncUniversityData({ force: true })) }
}
