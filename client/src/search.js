import Fuse from 'fuse.js'

/** Lower case, no accents, and single spaces instead of punctuation. */
const plain = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

/** What students type, and what the data calls it. Matched as whole words. */
const SHORT_NAMES = [
  ['lc ?([12])', 'learning centre $1'],
  ['(?:hostel|hor) ?([1-5])', 'hall of residence $1'],
  ['hostels?', 'hall of residence'],
  ['canteen|cafeteria|mess', 'food court'],
  ['center', 'centre'],
  ['lib', 'library'],
  ['gym', 'student activity centre'],
  ['cse|cs', 'computer science'],
  ['ece', 'electronics communication'],
  ['eee', 'electrical electronics'],
  ['mech', 'mechanical'],
  ['it', 'information technology'],
  ['ai ?ml|ai', 'artificial intelligence'],
  ['bca|mca', 'computer applications'],
  ['b ?tech|m ?tech', 'engineering'],
  ['mba|bba|b ?com', 'business'],
  ['llb|llm', 'law'],
  ['vc', 'vice chancellor'],
].map(([from, to]) => [new RegExp(`\\b(?:${from})\\b`, 'g'), to])

function variantsOf(q) {
  const typed = plain(q)
  const full = SHORT_NAMES.reduce((text, [from, to]) => text.replace(from, to), typed)
  return [...new Set([typed, full])]
}

const join = (fields) => plain(fields.flat().filter(Boolean).join(' | '))
const startsWord = (text, words) => ` ${text}`.includes(` ${words}`)
const hasWords = (text, words) => words.split(' ').every((w) => startsWord(text, w))

/** 0 is best. Null means no match. */
function rank(main, more, words) {
  if (startsWord(main, words)) return 0
  if (hasWords(main, words)) return 1
  if (startsWord(more, words)) return 2
  if (hasWords(`${main} ${more}`, words)) return 3
  if (words.length >= 3 && main.includes(words)) return 4
  return null
}

/**
 * Finds items by what `main` returns (names) and then `more` (descriptions), best first.
 * Only when nothing matches does it look for near misses in the names, and then `close` is true.
 */
export function search(items, q, main, more = () => []) {
  const variants = variantsOf(q)
  if (!variants[0]) return { items, close: false }
  const texts = items.map((item) => ({ item, main: join(main(item)), more: join(more(item)) }))

  const hits = texts.map((t) => {
    const ranks = variants.map((v) => rank(t.main, t.more, v)).filter((r) => r !== null)
    return { ...t, rank: ranks.length ? Math.min(...ranks) : null }
  }).filter((t) => t.rank !== null)
  if (hits.length) return { items: hits.sort((a, b) => a.rank - b.rank).map((t) => t.item), close: false }

  if (variants[0].length < 4) return { items: [], close: false }
  const fuse = new Fuse(texts, { keys: ['main'], threshold: 0.34, ignoreLocation: true, ignoreFieldNorm: true, includeScore: true })
  const near = variants.flatMap((v) => fuse.search(v)).sort((a, b) => a.score - b.score)
  // Keep only what is about as close as the best guess.
  const kept = near.filter((n) => n.score <= near[0].score + 0.08).map((n) => n.item.item)
  return { items: [...new Set(kept)], close: kept.length > 0 }
}
