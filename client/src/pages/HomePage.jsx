import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Footprints } from 'lucide-react'
import { useApi } from '../api'
import CampusSketch from '../components/CampusSketch'
import Photo from '../components/Photo'
import SiteSearch from '../components/SiteSearch'
import { schoolPhoto } from '../schoolPhotos'
import { FIRST_SCENE } from '../tour'

const START = 'main-gate'
const WALKS = [
  ['library', 'Library'], ['food-court', 'Food court'], ['learning-centre-1', 'Learning Centre 1'],
  ['school-of-performing-arts', 'Kalataranga'], ['football-ground', 'Football ground'],
]
const FEATURED = ['advanced-computing', 'performing-arts', 'law', 'design', 'applied-engineering', 'business']

export default function HomePage() {
  const places = useApi('/places')
  const campus = useApi('/map')
  const schools = useApi('/schools')
  const [to, setTo] = useState(WALKS[0][0])
  const route = useApi(`/route?from=${START}&to=${to}`)

  const featured = FEATURED.map((slug) => schools.data?.find((s) => s.slug === slug)).filter(Boolean)
  const heads = (schools.data || []).filter((s) => s.head?.photoUrl)
    .filter((s, i, all) => all.findIndex((x) => x.head.name === s.head.name) === i).slice(0, 6)

  return (
    <main className="home">
      <section className="hero">
        <CampusSketch campus={campus.data} places={places.data} route={route.data} />
        <div className="hero-text">
          <h1>Find your way around Alliance</h1>
          <p>Walking directions, a 360° look inside, and the people who teach here.</p>
          <SiteSearch places={places.data} schools={schools.data} />
          <div className="walks">
            <p id="walks-label">Walk from the main gate to</p>
            <div className="chips" role="group" aria-labelledby="walks-label">
              {WALKS.map(([slug, label]) => <button key={slug} className="chip" aria-pressed={slug === to} onClick={() => setTo(slug)}>{label}</button>)}
            </div>
            <p className="walk-result" aria-live="polite">
              {route.data && (
                <Link to={`/map?from=${START}&to=${to}`}>
                  <Footprints size={20} aria-hidden="true" /><span><strong>{route.data.durationMin} min</strong> {route.data.distanceM} m on foot</span> <ArrowRight size={18} aria-hidden="true" />
                </Link>
              )}
            </p>
          </div>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="home-section">
          <header><h2>Schools and departments</h2><Link to="/schools">All schools <ArrowRight size={18} aria-hidden="true" /></Link></header>
          <ul className="school-grid">
            {featured.map((s) => (
              <li key={s.slug}>
                <Link to={`/schools/${s.slug}`}>
                  <img src={schoolPhoto(s.slug)} alt="" loading="lazy" />
                  <strong>{s.name}</strong>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="tour-band">
        <img src="/photos/campus-walk.webp" alt="Students walking along a shaded path on campus" loading="lazy" />
        <div>
          <h2>Look around before you arrive</h2>
          <p>Step into labs, hostels, the moot court and the sports grounds in 360°.</p>
          <Link className="btn btn-gold" to={`/tour?scene=${encodeURIComponent(FIRST_SCENE)}`}>Start the tour <ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
      </section>

      {heads.length > 0 && (
        <section className="home-section">
          <header><h2>Meet the people leading each school</h2><Link to="/faculty">All faculty <ArrowRight size={18} aria-hidden="true" /></Link></header>
          <ul className="heads">
            {heads.map((s) => (
              <li key={s.slug}><Link to={`/schools/${s.slug}`}><Photo name={s.head.name} url={s.head.photoUrl} size={120} /><strong>{s.head.name}</strong><small>{s.name}</small></Link></li>
            ))}
          </ul>
        </section>
      )}

      <footer className="site-footer">
        <p>A student project, not an official university service. School and faculty details and photos are from <a href="https://www.alliance.edu.in/">alliance.edu.in</a>. Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>.</p>
      </footer>
    </main>
  )
}
