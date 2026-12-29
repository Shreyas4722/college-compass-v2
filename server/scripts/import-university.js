/**
 * Rebuilds data/faculty.json and data/schools.json from the university's public website.
 *
 *   npm run import:university            fetches everything, which takes about ten minutes
 *   npm run import:university -- <dir>   keeps downloads in <dir> and reuses what is there
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { cleanPerson, cleanSchool } from '../src/lib/cleanText.js'
import { parseCards, parseDepartment, parseProfile, parseSchool, SCHOOLS } from '../src/lib/universitySite.js'

const SITE = 'https://www.alliance.edu.in'
const cacheDir = process.argv[2]
if (cacheDir) mkdirSync(cacheDir, { recursive: true })

async function load(key, url, options) {
  const file = cacheDir && path.join(cacheDir, key)
  if (file && existsSync(file)) return readFileSync(file, 'utf8')
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, {
        ...options,
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; campus-directory-import)' },
        signal: AbortSignal.timeout(60_000),
      })
      if (!res.ok) throw new Error(`${res.status} from ${url}`)
      const body = await res.text()
      if (file) writeFileSync(file, body)
      return body
    } catch (err) {
      if (attempt === 3) throw err
      await new Promise((r) => setTimeout(r, 3000))
    }
  }
}

/** Runs four at a time, to go easy on the university's server. */
async function eachOf(items, work) {
  const queue = [...items.entries()]
  const results = []
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let next; (next = queue.shift());) results[next[0]] = await work(next[1])
  }))
  return results
}

async function listing(type, school = '') {
  const people = []
  for (let page = 1, pages = 1; page <= pages; page++) {
    const body = new URLSearchParams({
      action: 'faculty_listing_load_v2', type_id: type, page, search: '', school_filter: school, teach_filter: '', phd_filter: '',
    })
    const { data } = JSON.parse(await load(`list-${type}-${school}-${page}.json`, `${SITE}/wp-admin/admin-ajax.php`, { method: 'POST', body }))
    pages = Number(data.total_pages)
    people.push(...parseCards(data.html))
    if (page === pages) return { title: data.title, total: Number(data.total), schools: data.options?.school || [], people }
  }
  return { title: '', total: 0, schools: [], people }
}

// Who there is, and which of the site's six groups they are in.
const people = new Map()
const lists = await eachOf([1, 2, 3, 4, 5, 6], async (type) => ({ type, ...(await listing(type)) }))
for (const list of lists) {
  if (list.people.length !== list.total) throw new Error(`${list.title}: expected ${list.total} people, read ${list.people.length}`)
  for (const p of list.people) {
    if (!people.has(p.slug)) people.set(p.slug, { ...p, group: list.title, schools: [] })
  }
}
// Which school each person is in is only available by filtering the list.
await eachOf(lists.flatMap((l) => l.schools.map((id) => ({ type: l.type, id }))), async ({ type, id }) => {
  const school = SCHOOLS.find((s) => s.filterId === Number(id))
  if (!school) throw new Error(`The site has a school we don't know, number ${id}. Add it to SCHOOLS.`)
  for (const p of (await listing(type, id)).people) {
    const known = people.get(p.slug)
    if (known && !known.schools.includes(school.slug)) known.schools.push(school.slug)
  }
})

const faculty = await eachOf([...people.values()], async ({ url, ...person }) => ({
  ...person,
  ...parseProfile(await load(`person-${person.slug}.html`, url)),
  profileUrl: url,
}))

const schools = await eachOf(SCHOOLS, async ({ filterId, page, ...school }) => {
  if (!page) return { ...school, departments: [] }
  const url = `${SITE}/school/${page}/`
  const { departmentSlugs, ...info } = parseSchool(await load(`school-${page}.html`, url))
  const departments = []
  for (const slug of departmentSlugs) {
    const link = `${SITE}/department/${slug}/`
    departments.push({ slug, ...parseDepartment(await load(`department-${slug}.html`, link)), url: link })
  }
  return { ...school, ...info, departments, url }
})

const save = (name, data) => writeFileSync(new URL(`../data/${name}`, import.meta.url), `${JSON.stringify(data, null, 1)}\n`)
save('faculty.json', faculty.map(cleanPerson).sort((a, b) => a.slug.localeCompare(b.slug)))
save('schools.json', schools.map((s) => cleanSchool(s)))
console.log(`Saved ${faculty.length} people, ${schools.length} schools and ${schools.reduce((n, s) => n + s.departments.length, 0)} departments`)
