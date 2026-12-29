import test from 'node:test'
import assert from 'node:assert/strict'
import { cleanPerson, cleanSchool, cleanText } from '../src/lib/cleanText.js'
import { seedFaculty, seedSchools } from '../src/lib/campusData.js'

test('fixes spelling and spacing but leaves abbreviations and names alone', () => {
  assert.equal(cleanText('degree(M.E) in Information Technolgy from PRMIT, Badnera ,SGBAU'), 'degree (M.E) in Information Technology from PRMIT, Badnera, SGBAU')
  assert.equal(cleanText('data analysis.He joined Dr.Balaji .'), 'data analysis. He joined Dr. Balaji.')
  for (const same of ['Ph.D., M.Tech. and B.Sc.Ed.', 'Dr. M. Bina Celine Dorathy']) {
    assert.equal(cleanText(same), same)
  }
})

test('the saved data is already clean, so importing again changes nothing', () => {
  assert.deepEqual(seedFaculty.map(cleanPerson), seedFaculty)
  assert.deepEqual(seedSchools.map((s) => cleanSchool(s)), seedSchools)
  assert.doesNotMatch(JSON.stringify(seedSchools), /lorem ipsum/i)
})

test('a biography agrees with the job title above it', () => {
  const shelke = seedFaculty.find((p) => p.slug === 'dr-chetan-j-shelke')
  assert.equal(shelke.role, 'Professor')
  assert.match(shelke.bio.join(' '), /currently works as a Professor/)
  assert.doesNotMatch(shelke.bio.join(' '), /Associate Professor/)
})
