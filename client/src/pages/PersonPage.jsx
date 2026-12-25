import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, MapPin } from 'lucide-react'
import { useApi } from '../api'
import Photo from '../components/Photo'
import Status from '../components/Status'

export default function PersonPage() {
  const { slug } = useParams()
  const person = useApi(`/faculty/${slug}`)
  const schools = useApi('/schools')
  const p = person.data
  const theirs = (schools.data || []).filter((s) => p?.schools?.includes(s.slug))
  return (
    <main className="page person">
      <Link className="link" to="/faculty"><ArrowLeft size={18} /> All faculty</Link>
      <Status request={person} what="profile" />
      {p && (
        <>
          <div className="person-head">
            <Photo name={p.name} url={p.photoUrl} size={180} />
            <div>
              <h1>{p.name}</h1>
              {p.role && <p className="lead">{p.role}</p>}
              <p className="muted">{[p.degree, p.university].filter(Boolean).join(', ')}</p>
              <p>{theirs.map((s, i) => <span key={s.slug}>{i > 0 && ', '}<Link to={`/schools/${s.slug}`}>{s.name}</Link></span>)}{!theirs.length && p.group}</p>
              {p.officeHours && <p>Office hours: {p.officeHours}</p>}
              {p.email && <p><a href={`mailto:${p.email}`}>{p.email}</a></p>}
              {p.placeSlug && <div className="actions"><Link className="btn btn-main" to={`/map?place=${p.placeSlug}`}><MapPin size={18} /> Find their office{p.room && ` (room ${p.room})`}</Link></div>}
            </div>
          </div>
          <div className="prose">{p.bio?.map((line, i) => <p key={i}>{line}</p>)}</div>
          {p.sections?.map((s, i) => (
            <details key={i} className="department" open={p.sections.length === 1 && s.items.length < 12}>
              <summary>{s.title}</summary>
              <ul className="bullets prose">{s.items.map((item, n) => <li key={n}>{item}</li>)}</ul>
            </details>
          ))}
        </>
      )}
    </main>
  )
}
