import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, MapPin } from 'lucide-react'
import { useApi } from '../api'
import { usePageTitle } from '../usePageTitle'
import NotFoundPage from './NotFoundPage'
import People from '../components/People'
import Photo from '../components/Photo'
import Status from '../components/Status'
import { schoolPhoto } from '../schoolPhotos'

const Paragraphs = ({ lines }) => (lines || []).map((line, i) => <p key={i}>{line}</p>)

function Purpose({ vision, mission }) {
  if (!vision && !mission?.length) return null
  return (
    <details className="fold">
      <summary>Vision and mission</summary>
      {vision && <p>{vision}</p>}
      {mission?.length > 0 && <ul className="bullets">{mission.map((m, i) => <li key={i}>{m}</li>)}</ul>}
    </details>
  )
}

function Department({ department: d, open }) {
  return (
    <details className="department" id={d.slug} open={open}>
      <summary>{d.name}</summary>
      <div className="prose">
        <Paragraphs lines={d.about} />
        {d.programs?.length > 0 && (
          <><h4>Programmes</h4><ul className="bullets">{d.programs.map((p) => <li key={p.url}><a href={p.url} target="_blank" rel="noreferrer">{p.name}</a></li>)}</ul></>
        )}
        {d.highlights?.length > 0 && (
          <><h4>What it offers</h4><dl>{d.highlights.map((h, i) => <div key={i}><dt>{h.title}</dt>{h.text && <dd>{h.text}</dd>}</div>)}</dl></>
        )}
        <Purpose vision={d.vision} mission={d.mission} />
      </div>
    </details>
  )
}

export default function SchoolPage() {
  const { slug } = useParams()
  const school = useApi(`/schools/${slug}`)
  const people = useApi(`/faculty?school=${slug}`)
  const s = school.data
  usePageTitle(s?.name)
  const photo = schoolPhoto(slug)
  if (school.error?.status === 404) return <NotFoundPage />
  return (
    <main className="page">
      <Link className="link" to="/schools"><ArrowLeft size={18} /> All schools</Link>
      <Status request={school} what="school" />
      {s && (
        <>
          <div className={photo ? 'school-head with-photo' : 'school-head'}>
            <div>
              <h1>{s.name}</h1>
              <Paragraphs lines={s.about} />
              {s.placeSlug && <div className="actions"><Link className="btn btn-main" to={`/map?place=${s.placeSlug}`}><MapPin size={18} /> Find it on the map</Link></div>}
            </div>
            {photo && <img src={photo} alt="" />}
          </div>

          {s.departments?.length > 0 && (
            <section><h2>Departments</h2>{s.departments.map((d) => <Department key={d.slug} department={d} open={s.departments.length === 1} />)}</section>
          )}
          {s.head && (
            <section className="head">
              <Photo name={s.head.name} url={s.head.photoUrl} size={140} />
              <div className="prose">
                <h2>{s.head.name}</h2>
                {s.head.title && <p className="muted">{s.head.title}</p>}
                {s.head.message?.length > 0 && <details className="fold"><summary>Read their message</summary><Paragraphs lines={s.head.message} /></details>}
              </div>
            </section>
          )}
          <Purpose vision={s.vision} mission={s.mission} />
          {people.data?.length > 0 && <section><h2>People ({people.data.length})</h2><People people={people.data} /></section>}
          <Status request={people} what="people" />
        </>
      )}
    </main>
  )
}
