import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import { useApi } from '../api'
import { search } from '../search'
import Photo from './Photo'
import Sign from './Sign'

const nameOf = (x) => [x.name]
const withAliases = (x) => [x.name, x.aliases]

/** One box that finds places, schools, departments and people. People load on first use, as it's the longest list. */
export default function SiteSearch({ places, schools }) {
  const [q, setQ] = useState('')
  const [used, setUsed] = useState(false)
  const people = useApi(used ? '/faculty' : null)
  const typed = q.trim().length >= 2

  // A school goes by the same short names as its place on the map.
  const teaching = useMemo(() => (schools || []).flatMap((s) => [
    { key: `s-${s.slug}`, to: `/schools/${s.slug}`, name: s.name, note: 'School', aliases: places?.find((p) => p.slug === s.placeSlug)?.aliases },
    ...s.departments.map((d) => ({ key: `d-${s.slug}-${d.slug || d.name}`, to: `/schools/${s.slug}`, name: d.name, note: s.name })),
  ]), [schools, places])

  const { results, close } = useMemo(() => {
    if (!typed) return { results: [] }
    const found = [
      { ...search(places || [], q, withAliases), show: (p) => ({
        key: `p-${p.slug}`, to: `/map?place=${p.slug}`, name: p.name, note: p.building ? `In ${p.building}` : 'On the map', icon: <Sign category={p.category} size={40} />,
      }) },
      { ...search(teaching, q, withAliases), show: (s) => ({ ...s, icon: <Sign category="academic" size={40} /> }) },
      { ...search(people.data || [], q, nameOf), show: (f) => ({
        key: `f-${f.slug}`, to: `/faculty/${f.slug}`, name: f.name, note: f.role || f.group, icon: <Photo name={f.name} url={f.photoUrl} size={40} />,
      }) },
    ]
    // Near misses in one list would only distract from real matches in another.
    const exact = found.filter((f) => !f.close && f.items.length)
    const use = exact.length ? exact : found
    return { results: use.flatMap((f) => f.items.slice(0, 4).map(f.show)), close: !exact.length }
  }, [typed, q, places, teaching, people.data])

  const searching = people.loading && (!results.length || close)

  return (
    <div className="site-search">
      <label className="search">
        <Search size={22} aria-hidden="true" />
        <input type="search" value={q} onFocus={() => setUsed(true)} onChange={(e) => setQ(e.target.value)} placeholder="Place, department or person" aria-label="Search places, departments and people" />
      </label>
      {typed && (
        <div className="search-results">
          {results.length > 0 && close && !searching && <p role="status">No exact match. Did you mean:</p>}
          <ul>
            {results.map((r) => (
              <li key={r.key}><Link to={r.to}>{r.icon}<span><strong>{r.name}</strong><small>{r.note}</small></span></Link></li>
            ))}
          </ul>
          {!results.length && <p role="status">{searching ? 'Searching…' : 'Nothing matches. Try a shorter word.'}</p>}
        </div>
      )}
    </div>
  )
}
