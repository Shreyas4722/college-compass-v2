import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Footprints } from 'lucide-react'
import { useApi } from '../api'
import CampusSketch from '../components/CampusSketch'
import Photo from '../components/Photo'
import SiteSearch from '../components/SiteSearch'
import ScrollReveal from '../components/ScrollReveal'
import Card from '../components/Card'
import Skeleton from '../components/Skeleton'
import { useReducedMotion } from 'motion/react'
import { schoolPhoto } from '../schoolPhotos'
import { FIRST_SCENE } from '../tour'
import { withoutTitle } from '../names'

const START = 'main-gate'
const WALKS = [
  ['library', 'Library'], ['food-court', 'Food court'], ['learning-centre-1', 'Learning Centre 1'],
  ['school-of-performing-arts', 'Kalataranga'], ['football-ground', 'Football ground'],
]
const FEATURED = ['advanced-computing', 'performing-arts', 'law', 'design', 'applied-engineering', 'business']

const initials = (name) => withoutTitle(name).split(/\s+/).slice(0, 2).map((w) => w[0]).join('')

export default function HomePage() {
  const places = useApi('/places')
  const campus = useApi('/map')
  const schools = useApi('/schools')
  const [to, setTo] = useState(WALKS[0][0])
  const route = useApi(`/route?from=${START}&to=${to}`)

  const featured = FEATURED.map((slug) => schools.data?.find((s) => s.slug === slug)).filter(Boolean)
  const heads = (schools.data || []).filter((s) => s.head?.photoUrl)
    .filter((s, i, all) => all.findIndex((x) => x.head.name === s.head.name) === i).slice(0, 6)
  const schoolsLoading = schools.loading && !schools.data
  const reduced = useReducedMotion()
  const [paused, setPaused] = useState(false)
  const pause = () => setPaused(true)
  const resume = () => setPaused(false)
  const togglePause = () => setPaused((p) => !p)

  function PersonCard({ s, loop }) {
    return (
      <li
        key={loop ? `loop-${s.slug}` : s.slug}
        className={`heads-card${loop ? ' heads-card--loop' : ''}`}
        aria-hidden={loop || undefined}
        tabIndex={loop ? -1 : undefined}
      >
        <Card>
          <Link to={`/schools/${s.slug}`} className="heads-link">
            <div className="heads-photo-wrap">
              <Photo name={s.head.name} url={s.head.photoUrl} size={100} />
              <div className="heads-ring" aria-hidden="true" />
            </div>
            <strong>{s.head.name}</strong>
            <small>{s.name}</small>
            <span className="heads-view">View school →</span>
          </Link>
        </Card>
      </li>
    )
  }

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

      {(featured.length > 0 || schoolsLoading) && (
        <section className="home-section school-section">
          <header><h2>Schools and departments</h2><Link to="/schools">All schools <ArrowRight size={18} aria-hidden="true" /></Link></header>
          <ul className="school-gallery">
            {schoolsLoading
              ? [1, 2, 3, 4, 5, 6].map((i) => (
                  <li key={i} className="gallery-card"><Card hover={false}><Skeleton height="240px" width="100%" /><Skeleton height="1.4rem" width="45%" style={{ marginTop: 'auto' }} /></Card></li>
                ))
              : featured.map((s, i) => (
                  <ScrollReveal key={s.slug} once y={40} delay={i * 0.1}>
                    <li className="gallery-card"><Card><Link to={`/schools/${s.slug}`}>
                      <div className="card-media">
                        {schoolPhoto(s.slug) ? (
                          <img src={schoolPhoto(s.slug)} alt="" loading="lazy" />
                        ) : (
                          <div className="card-placeholder">{initials(s.name)}</div>
                        )}
                        <div className="card-name"><strong>{s.name}</strong></div>
                      </div>
                    </Link></Card></li>
                  </ScrollReveal>
                ))}
          </ul>
        </section>
      )}

      <section className="home-section tour-section">
        <div className="tour-band">
          <div className="tour-media">
            <img src="/photos/campus-walk.webp" alt="Students walking along a shaded path on campus" loading="lazy" />
          </div>
          <div className="tour-text">
            <h2>Look around before you arrive</h2>
            <p>Step into labs, hostels, the moot court and the sports grounds in 360°.</p>
            <Link className="btn btn-gold" to={`/tour?scene=${encodeURIComponent(FIRST_SCENE)}`}>Start the tour <ArrowRight size={18} aria-hidden="true" /></Link>
          </div>
        </div>
      </section>

      {(heads.length > 0 || schoolsLoading) && (
        <section className="home-section heads-section" aria-label="School leaders">
          <header>
            <h2>Meet the people leading each school</h2>
            {!schoolsLoading && (
              <div className="heads-controls">
                <button
                  className="pause-btn"
                  aria-label={paused ? 'Resume scrolling leaders' : 'Pause scrolling leaders'}
                  aria-pressed={paused}
                  onClick={togglePause}
                >
                  {paused ? 'Play' : 'Pause'}
                </button>
                <Link to="/faculty">All faculty <ArrowRight size={18} aria-hidden="true" /></Link>
              </div>
            )}
          </header>

          {schoolsLoading ? (
            <ul className="heads-grid heads-grid--loading">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <li key={i} className="gallery-card">
                  <Card hover={false}>
                    <Skeleton height="100" width="100" borderRadius={50} />
                    <Skeleton height="1.2rem" width="60%" />
                    <Skeleton height="1rem" width="75%" style={{ marginTop: '0.35rem' }} />
                  </Card>
                </li>
              ))}
            </ul>
          ) : reduced ? (
            <ul className="heads-grid">
              {heads.map((s) => <PersonCard key={s.slug} s={s} />)}
            </ul>
          ) : (
            <div
              className="heads-marquee"
              onMouseEnter={pause}
              onMouseLeave={resume}
              onTouchStart={pause}
              onTouchEnd={resume}
            >
              <div className="heads-track" data-paused={paused}>
                {heads.map((s) => <PersonCard key={s.slug} s={s} />)}
                {heads.map((s) => <PersonCard key={s.slug} s={s} loop />)}
              </div>
            </div>
          )}
        </section>
      )}

      <footer className="site-footer">
        <p>A student project, not an official university service. School and faculty details and photos are from <a href="https://www.alliance.edu.in/">alliance.edu.in</a>. Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>.</p>
      </footer>
    </main>
  )
}
