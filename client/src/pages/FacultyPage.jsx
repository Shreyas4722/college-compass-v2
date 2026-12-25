import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { useApi } from '../api'
import People from '../components/People'
import Status from '../components/Status'
import { withoutTitle } from '../names'

const PAGE = 60

export default function FacultyPage() {
  const faculty = useApi('/faculty')
  const schools = useApi('/schools')
  const [params, setParams] = useSearchParams()
  const [limit, setLimit] = useState(PAGE)
  // In the address, so that coming back from someone's page keeps the search.
  const [q, school, group] = ['q', 'school', 'group'].map((k) => params.get(k) || '')
  const set = (key, value) => {
    setLimit(PAGE)
    setParams((p) => { value ? p.set(key, value) : p.delete(key); return p }, { replace: true })
  }

  const all = useMemo(() => [...(faculty.data || [])].sort((a, b) => withoutTitle(a.name).localeCompare(withoutTitle(b.name))), [faculty.data])
  const groups = [...new Set(all.map((f) => f.group).filter(Boolean))]
  const needle = q.trim().toLowerCase()
  const shown = all.filter((f) =>
    (!school || f.schools?.includes(school)) && (!group || f.group === group) &&
    [f.name, f.role, f.university, f.degree].join(' ').toLowerCase().includes(needle))

  return (
    <main className="page">
      <h1>Faculty</h1>
      <Status request={faculty} what="faculty" />
      {faculty.data && (
        <>
          <div className="filters">
            <label className="search">
              <Search size={20} aria-hidden="true" />
              <input type="search" value={q} onChange={(e) => set('q', e.target.value)} placeholder="Name, subject or university" aria-label="Search faculty" />
            </label>
            <select value={school} onChange={(e) => set('school', e.target.value)} aria-label="School">
              <option value="">All schools</option>
              {(schools.data || []).filter((s) => s.people).map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
            </select>
            <select value={group} onChange={(e) => set('group', e.target.value)} aria-label="Type of faculty">
              <option value="">All types</option>
              {groups.map((g) => <option key={g}>{g}</option>)}
            </select>
          </div>
          <p className="muted" role="status">{shown.length} {shown.length === 1 ? 'person' : 'people'}</p>
          <People people={shown.slice(0, limit)} />
          {shown.length > limit && <button className="btn more" onClick={() => setLimit(limit + PAGE)}>Show more</button>}
          {!shown.length && <p className="notice">Nobody matches. Try a surname on its own.</p>}
        </>
      )}
    </main>
  )
}
