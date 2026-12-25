/** Reads pages of www.alliance.edu.in. Used only by scripts/import-university.js. */
import { parse } from 'node-html-parser'

/**
 * filterId is the school's number in the site's faculty filter, and page its address under /school/.
 * Some schools have only one of the two. placeSlug is where it is on our map.
 */
export const SCHOOLS = [
  { slug: 'business', name: 'School of Business', filterId: 6, page: 'school-of-business', placeSlug: 'school-of-business' },
  { slug: 'law', name: 'School of Law', filterId: 11, page: 'school-of-law', placeSlug: 'school-of-law' },
  { slug: 'advanced-computing', name: 'School of Advanced Computing', filterId: 3, page: 'alliance-school-of-advanced-computing', placeSlug: 'school-of-computing' },
  { slug: 'applied-engineering', name: 'School of Applied Engineering', filterId: 4, page: 'alliance-school-of-applied-engineering', placeSlug: 'school-of-engineering' },
  { slug: 'sciences', name: 'School of Sciences', filterId: 14, page: 'alliance-school-of-sciences', placeSlug: 'school-of-sciences' },
  { slug: 'liberal-arts', name: 'School of Liberal Arts', filterId: 12, page: 'alliance-school-of-liberal-arts', placeSlug: 'school-of-liberal-arts' },
  { slug: 'design', name: 'School of Design', filterId: 8, page: 'alliance-school-of-design', placeSlug: 'school-of-design' },
  { slug: 'economics', name: 'School of Economics', filterId: 9, page: 'alliance-school-of-economics', placeSlug: 'school-of-economics' },
  { slug: 'performing-arts', name: 'School of Performing, Visual and Creative Arts', filterId: 13, page: 'alliance-school-of-performing-visual-and-creative-arts', placeSlug: 'school-of-performing-arts' },
  { slug: 'film-and-media', name: 'School of Film and Media Studies', filterId: 10, placeSlug: 'school-of-film-and-media' },
  { slug: 'biotechnology', name: 'School of Biotechnology', filterId: 5 },
  { slug: 'computer-applications', name: 'School of Computer Applications', filterId: 7 },
  { slug: 'aviation-studies', name: 'School of Aviation Studies', page: 'alliance-school-of-aviation-studies' },
  { slug: 'management-and-technology', name: 'School of Management and Technology', page: 'school-of-management-and-technology' },
  { slug: 'quantum-ai', name: 'Quantum AI School for Advanced Research', page: 'quantum-ai-school-for-advanced-research' },
  { slug: 'doctoral-studies', name: 'Faculty of Doctoral Studies', page: 'faculty-of-doctoral-studies' },
  { slug: 'ascent-college', name: 'Alliance Ascent College', filterId: 2, page: 'alliance-ascent-college' },
  { slug: 'distance-education', name: 'Centre for Distance and Online Education', filterId: 15 },
  { slug: 'administration', name: 'Administration', filterId: 1, placeSlug: 'admin-block' },
]

// The site shows some text with a backslash before each quote, or with "&amp;" spelled out.
const ENTITIES = { '&amp;': '&', '&quot;': '"', '&#039;': "'", '&lt;': '<', '&gt;': '>', '&nbsp;': ' ' }
const tidy = (text = '') => text.replace(/\\+(['"])/g, '$1').replace(/&(amp|quot|#039|lt|gt|nbsp);/g, (e) => ENTITIES[e]).replace(/[\s\u00a0]+/g, ' ').trim()
const textOf = (node) => tidy(node?.textContent)
const imageOf = (node) => {
  const url = node?.getAttribute('data-lazy-src') || node?.getAttribute('src')
  return url?.startsWith('https://') ? encodeURI(decodeURI(url)).replace('://alliance.edu.in', '://www.alliance.edu.in') : undefined
}
const compact = (object) => Object.fromEntries(Object.entries(object).filter(([, v]) => v && v.length !== 0))

/** Splits a node into its paragraphs and list items, whichever way the page's author typed them. */
function linesOf(node) {
  if (!node) return []
  const html = node.innerHTML
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g, '')
    .replace(/<br\s*\/?>|<\/?(p|li|ul|ol|div|h\d|tr|table)[^>]*>|\r?\n\s*\r?\n/gi, '\u2028')
  return html.split('\u2028').map((part) => textOf(parse(`<i>${part}</i>`)).replace(/^[•●▪·*]\s*/, '')).filter(Boolean)
}

export function parseCards(html) {
  return parse(html).querySelectorAll('.faculty-card').map((card) => {
    const url = card.querySelector('a').getAttribute('href').replace(/\/+$/, '')
    return {
      slug: url.split('/').pop(),
      url: `${url}/`,
      ...compact({
        name: textOf(card.querySelector('h4')),
        degree: textOf(card.querySelector('.degree')),
        university: textOf(card.querySelector('.institution')),
        photoUrl: imageOf(card.querySelector('.faculty-image img')),
      }),
    }
  })
}

export function parseProfile(html) {
  const page = parse(html, { comment: false })
  const content = page.querySelector('.about-content')
  if (!content) throw new Error('This page has no profile on it')
  const sections = content.querySelectorAll('.program-item').map((item) => ({
    title: textOf(item.querySelector('.program-title')),
    items: linesOf(item.querySelector('.program-content')),
  })).filter((s) => s.items.length)
  const role = textOf(content.querySelector('p.about-subtitle'))
  // What is left after the headings and the fold-out sections is the biography.
  content.querySelectorAll('.about-label, .about-title, .about-subtitle, .program-accordion').forEach((n) => n.remove())
  return compact({ role, bio: linesOf(content), sections })
}

function visionAndMission(page) {
  return compact({
    vision: linesOf(page.querySelector('#collapse-A .card-body')).filter((l) => !/^(Guided|Driven) by/i.test(l)).join(' '),
    mission: linesOf(page.querySelector('#collapse-B .card-body')).filter((l) => !/^(Guided|Driven) by/i.test(l))
      .map((l) => l.replace(/^M\d+\s*[.:]\s*/, '')).filter(Boolean),
  })
}

export function parseSchool(html) {
  const page = parse(html, { comment: false })
  const message = linesOf(page.querySelector('.dean-message .readmore-text-content')).filter((l) => !/^From the .* Desk$/i.test(l))
  const headName = textOf(page.querySelector('.dean-social-holder h4'))
  // Messages end with a signature: name, title, school.
  const bare = (name) => name.toLowerCase().replace(/^(dr|mr|ms|mrs|prof)\b/, '').replace(/[^a-z]/g, '')
  const signed = headName ? message.findLastIndex((line) => bare(line) === bare(headName)) : -1
  const departmentLinks = page.querySelectorAll('a[href*="/department/"]').map((a) => a.getAttribute('href').replace(/\/+$/, '').split('/').pop())
  return {
    ...compact({
      about: linesOf(page.querySelector('.manag-cont')).slice(1),
      photoUrl: imageOf(page.querySelector('.manag-img img')),
      ...visionAndMission(page),
    }),
    ...(headName && {
      head: compact({
        name: headName,
        title: signed > 0 ? message[signed + 1] : undefined,
        photoUrl: imageOf(page.querySelector('.dean-image img')),
        message: signed > 0 ? message.slice(0, signed) : message,
      }),
    }),
    departmentSlugs: [...new Set(departmentLinks)].filter((s) => s && s !== 'department'),
  }
}

export function parseDepartment(html) {
  const page = parse(html, { comment: false })
  const programs = page.querySelectorAll('#courseList .course-item a').map((a) => ({ name: textOf(a), url: a.getAttribute('href') }))
  return compact({
    name: textOf(page.querySelector('.banner-content .section-title')) || textOf(page.querySelector('.banner-content h2')),
    about: linesOf(page.querySelector('.about-container .section-content')),
    highlights: page.querySelectorAll('.accordian-box .accordion-item').map((item) => compact({
      title: textOf(item.querySelector('.accordion-header')),
      text: linesOf(item.querySelector('.acc-textbox')).join(' '),
    })),
    ...visionAndMission(page),
    programs: programs.filter((p, i) => programs.findIndex((x) => x.url === p.url) === i),
  })
}
