import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

/**
 * WhatsApp and other apps read a link's preview from the HTML and never run our JavaScript.
 * So after the build, each page gets its own copy of index.html with its own title and
 * description. The app itself is the same in every copy.
 */
const HOST = process.env.VERCEL_PROJECT_PRODUCTION_URL || 'college-compass-one.vercel.app'
const SITE = 'College Compass'
const DESCRIPTION = 'Map, walking directions and faculty directory for Alliance University, Bengaluru.'

const escape = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const shorten = (s) => (s.length > 160 ? `${s.slice(0, 157).replace(/\s+\S*$/, '')}…` : s)

const PAGES = [
  ['', `${SITE} | Alliance University map`, DESCRIPTION],
  ['map', 'Campus map', 'Find any building at Alliance University and get walking directions to it.'],
  ['tour', '360° tour', 'Look around the Alliance University campus in 360°.'],
  ['schools', 'Schools and departments', 'The schools, departments and programmes at Alliance University.'],
  ['faculty', 'Faculty', 'Search the people who teach and work at Alliance University.'],
  ['about', 'About', 'What College Compass is, and who made it.'],
]

/** Schools and people come from the server's data. Without it, their links use the home page's preview. */
function dataPages() {
  const read = (name) => {
    const file = new URL(`../server/data/${name}.json`, import.meta.url)
    return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : []
  }
  return [
    ...read('schools').map((s) => [`schools/${s.slug}`, s.name, s.about?.[0] || `${s.name} at Alliance University.`]),
    ...read('faculty').map((f) => [`faculty/${f.slug}`, f.name, [f.role, 'Alliance University'].filter(Boolean).join(', ')]),
  ]
}

function fill(html, [page, name, about]) {
  const title = escape(page ? `${name} | ${SITE}` : name)
  const description = escape(shorten(about))
  const tags = [
    ['og:type', 'website'], ['og:site_name', SITE], ['og:title', title], ['og:description', description],
    ['og:url', `https://${HOST}/${page}`], ['og:image', `https://${HOST}/share.jpg`],
    ['og:image:width', '1200'], ['og:image:height', '630'], ['og:image:alt', 'The main gate of Alliance University'],
  ].map(([k, v]) => `<meta property="${k}" content="${v}">`)
  return html
    .replace(/<title>.*?<\/title>/, () => `<title>${title}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, (_, start) => start + description)
    .replace('<!-- share -->', () => [...tags, '<meta name="twitter:card" content="summary_large_image">'].join('\n  '))
}

export function sharePages() {
  let out
  return {
    name: 'share-pages',
    apply: 'build',
    configResolved(config) { out = path.resolve(config.root, config.build.outDir) },
    // Before the service worker is made, so that it stores the finished index.html.
    writeBundle() {
      const html = readFileSync(path.join(out, 'index.html'), 'utf8')
      for (const page of [...PAGES, ...dataPages()]) {
        const dir = path.join(out, page[0])
        mkdirSync(dir, { recursive: true })
        writeFileSync(path.join(dir, 'index.html'), fill(html, page))
      }
    },
  }
}
