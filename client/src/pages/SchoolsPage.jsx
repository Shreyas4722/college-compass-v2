import { Link } from 'react-router-dom'
import { useApi } from '../api'
import Status from '../components/Status'
import { schoolPhoto } from '../schoolPhotos'

const count = (n, one, many) => (n ? `${n} ${n === 1 ? one : many}` : null)

export default function SchoolsPage() {
  const schools = useApi('/schools')
  return (
    <main className="page">
      <h1>Schools and departments</h1>
      <Status request={schools} what="schools" />
      <ul className="school-list">
        {(schools.data || []).map((s) => (
          <li key={s.slug}>
            {schoolPhoto(s.slug) ? <img src={schoolPhoto(s.slug)} alt="" loading="lazy" /> : <span className="no-photo" aria-hidden="true" />}
            <div>
              <h2><Link to={`/schools/${s.slug}`}>{s.name}</Link></h2>
              <p className="muted">{[count(s.people, 'person', 'people'), count(s.departments.length, 'department', 'departments'), count(s.programs, 'programme', 'programmes')].filter(Boolean).join(', ')}</p>
              {s.summary && <p className="clamp">{s.summary}</p>}
            </div>
          </li>
        ))}
      </ul>
    </main>
  )
}
