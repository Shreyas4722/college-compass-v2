/** Tidies text from the university's website. Used by scripts/import-university.js. */

// Only words that are plainly mistyped. Names of people, companies and works are left alone.
const TYPOS = {
  Technolgy: 'Technology', Unviersity: 'University', Electonics: 'Electronics', Geneal: 'General',
  Planation: 'Plantation', Shorfest: 'ShortFest', practisioner: 'practitioner', desciple: 'disciple',
  endowement: 'endowment', resarch: 'research', culurally: 'culturally', handson: 'hands-on',
  softwares: 'software', fundings: 'funding', Aircrafts: 'Aircraft', Spacecrafts: 'Spacecraft', "busines's": 'business',
}
const TYPO = new RegExp(`\\b(${Object.keys(TYPOS).join('|')})\\b`, 'g')

/** Spelling, and spaces around punctuation. Never changes what is said. */
export const cleanText = (text) => text
  .replace(TYPO, (word) => TYPOS[word])
  .replace(/\band and\b/g, 'and')
  .replace(/ ,(?=[A-Za-z])/g, ', ')
  .replace(/ +([,.;:])(?= |$)/g, '$1')
  .replace(/,,+/g, ',')
  .replace(/([a-z]),(?=[A-Za-z])/g, '$1, ')
  .replace(/([a-z]{3})\.(?=(?:He|She|Her|His|Having|There|The|While|Together|Member|Congrats)\b)/g, '$1. ')
  .replace(/\b(Dr|Smt|Sri|[Pp]rof|St|Asst)\.(?=[A-Z][a-z])/g, '$1. ')
  .replace(/([a-z])\((?=[A-Z])/g, '$1 (')

/**
 * Biographies whose job title is out of date: the title at the top of the same page on the
 * university's website, which is the one we show, says otherwise. The biography is matched to it.
 */
const CORRECTIONS = {
  'dr-aparna-choudhary': [['is an Assistant Professor in the area', 'is an Associate Professor in the area']],
  'dr-chetan-j-shelke': [
    ['works as an Associate Professor', 'works as a Professor'],
    ['areas of specialization).', 'areas of specialization.'],
  ],
  'dr-harinath-aireddy': [['He is an Assistant Professor and', 'He is an Associate Professor and']],
  'dr-p-senthamaraikannan': [['currently an Assistant Professor', 'currently an Associate Professor']],
  'dr-rekha-r-nair': [['position of Assistant Professor', 'position of Associate Professor']],
  'dr-saswati-debnath': [['is an Assistant Professor of', 'is an Associate Professor of']],
  'dr-showkat-ahmad-wani': [['is a Senior Scale Assistant Professor at, the', 'is an Associate Professor at the']],
  'dr-sukanya-kundu': [['is an Associate Professor at', 'is a Professor at']],
  'dr-tina-babu': [['position of Assistant Professor', 'position of Associate Professor']],
}

export function cleanPerson(person) {
  const fix = (line) => (CORRECTIONS[person.slug] || []).reduce((text, [from, to]) => text.replace(from, to), cleanText(line))
  // Publications are left exactly as cited.
  return Object.fromEntries(Object.entries(person).map(([key, value]) => {
    if (key === 'bio') return [key, value.map(fix)]
    return [key, ['role', 'degree', 'university'].includes(key) ? cleanText(value) : value]
  }))
}

const FILLER = /lorem ipsum/i
const KEEP = new Set(['slug', 'placeSlug', 'url', 'photoUrl'])

/** Also drops the "Lorem Ipsum" that some pages still have where their text should be. */
export function cleanSchool(value, key) {
  if (KEEP.has(key)) return value
  if (typeof value === 'string') return cleanText(value)
  if (Array.isArray(value)) return value.filter((v) => !FILLER.test(typeof v === 'string' ? v : `${v.title} ${v.text}`)).map((v) => cleanSchool(v))
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value)
      .filter(([, v]) => !(typeof v === 'string' && FILLER.test(v)))
      .map(([k, v]) => [k, cleanSchool(v, k)])
      .filter(([k, v]) => k === 'departments' || !Array.isArray(v) || v.length))
  }
  return value
}
