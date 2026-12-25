import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import { useApi } from '../api'
import Photo from './Photo'
import Sign from './Sign'

const has = (needle, ...texts) => texts.flat().filter(Boolean).join(' ').toLowerCase().includes(needle)

/** One box that finds places, schools and people. People load on first use, as it's the longest list. */
export default function SiteSearch({ places, schools }) {
  const [q, setQ] = useState('')
  const [used, setUsed] = useState(false)
  const people = useApi(used ? '/faculty' : null)
  const needle = q.trim().toLowerCase()

  const results = needle.length < 2 ? [] : [
    ...(places || []).filter((p) => has(needle, p.name, p.aliases)).slice(0, 4).map((p) => ({
      key: `p-${p.slug}`, to: `/map?place=${p.slug}`, name: p.name, note: p.building ? `In ${p.building}` : 'On the map', icon: <Sign category={p.category} size={40} />,
    })),
    ...(schools || []).filter((s) => has(needle, s.departments.map((d) => d.name))).slice(0, 2).map((s) => ({
      key: `s-${s.slug}`, to: `/schools/${s.slug}`, name: s.departments.find((d) => has(needle, d.name)).name, note: s.name, icon: <Sign category="academic" size={40} />,
    })),
    ...(people.data || []).filter((f) => has(needle, f.name)).slice(0, 4).map((f) => ({
      key: `f-${f.slug}`, to: `/faculty/${f.slug}`, name: f.name, note: f.role || f.group, icon: <Photo name={f.name} url={f.photoUrl} size={40} />,
    })),
  ]

  return (
    <div className="site-search">
      <label className="search">
        <Search size={22} aria-hidden="true" />
        <input type="search" value={q} onFocus={() => setUsed(true)} onChange={(e) => setQ(e.target.value)} placeholder="Place, department or person" aria-label="Search places, departments and people" />
      </label>
      {needle.length >= 2 && (
        <div className="search-results">
          <ul>
            {results.map((r) => (
              <li key={r.key}><Link to={r.to}>{r.icon}<span><strong>{r.name}</strong><small>{r.note}</small></span></Link></li>
            ))}
          </ul>
          {!results.length && <p role="status">{people.loading ? 'Searching…' : 'Nothing matches. Try a shorter word.'}</p>}
        </div>
      )}
    </div>
  )
}
