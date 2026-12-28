import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ExternalLink, MapPin, Maximize, RotateCcw, Search, X } from 'lucide-react'
import { useApi } from '../api'
import { useNavigate } from 'react-router-dom'
import { FIRST_SCENE, sceneUrl, TOUR, tourPath } from '../tour'
import { useReducedMotion } from 'motion/react'

export default function TourPage() {
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('All')
  const scene = params.get('scene') || FIRST_SCENE
  const places = useApi('/places') // only for the "show on map" link, so failures are quiet
  const reduced = useReducedMotion()
  const navigate = useNavigate()

  const frame = useRef(null)
  const [firstUrl] = useState(() => sceneUrl(scene))
  const shown = useRef(scene)
  // Changing only the #hash moves the running tour instead of reloading it, and replace()
  // keeps the browser's Back button working for our own pages.
  const open = (name) => {
    shown.current = name
    // The extra value makes the hash new even when returning to the scene picked last.
    frame.current?.contentWindow.location.replace(`${sceneUrl(name)}&visit=${Date.now()}`)
  }
  useEffect(() => { if (shown.current !== scene) open(scene) }, [scene])

  // The tour's own Start button always jumps to the main gate. We can't see inside the frame,
  // but focus moving into it means the visitor has clicked there, so send the scene again once.
  const latest = useRef(scene)
  useEffect(() => { latest.current = scene }, [scene])
  useEffect(() => {
    let timer
    const onBlur = () => {
      if (document.activeElement !== frame.current) return
      window.removeEventListener('blur', onBlur)
      timer = setTimeout(() => latest.current !== FIRST_SCENE && open(latest.current), 1500)
    }
    window.addEventListener('blur', onBlur)
    return () => { window.removeEventListener('blur', onBlur); clearTimeout(timer) }
  }, [])

  const pick = (name) => {
    if (name === scene) open(name)
    else setParams({ scene: name }, { replace: true })
  }

  const needle = q.trim().toLowerCase()

  // All scenes in order across groups, for Prev/Next navigation.
  const allScenes = TOUR.flatMap((g) => g.scenes.map((s) => ({ ...s, group: g.title })))

  // Filter groups by category and search.
  const groups = TOUR
    .filter((g) => category === 'All' || g.title === category)
    .map((g) => ({
      ...g,
      scenes: g.scenes.filter((s) =>
        `${g.title} ${s.label} ${s.name}`.toLowerCase().includes(needle)
      )
    }))
    .filter((g) => g.scenes.length)

  const home = TOUR.find((g) => g.scenes.some((s) => s.name === scene))
  const label = home?.scenes.find((s) => s.name === scene).label || scene
  const place = places.data?.find((p) => !p.building && tourPath(p.tourUrl) === `/tour?scene=${encodeURIComponent(scene)}`)
    || places.data?.find((p) => p.slug === home?.place)

  const currentIdx = allScenes.findIndex((s) => s.name === scene)
  const prevScene = allScenes[(currentIdx - 1 + allScenes.length) % allScenes.length]
  const nextScene = allScenes[(currentIdx + 1) % allScenes.length]

  const totalResults = groups.reduce((sum, g) => sum + g.scenes.length, 0)

  const sceneRef = useRef(null)
  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' })
    }
  }, [scene, reduced])

  const clear = () => setQ('')

  return (
    <main className="map-page tour-page">
      <div className="map">
        {/* No fullscreen permission: Start would use it to cover the scene list. */}
        <iframe ref={frame} src={firstUrl} title="Alliance University 360° tour" allow="gyroscope; accelerometer" />
      </div>
      <section className="panel" aria-label="Tour scenes">
        <header className="panel-header">
          <h1>360° tour</h1>
          <p>Press Start in the tour and close its help box, then drag to look around. Pick a scene here to jump to it.</p>
        </header>

        <div className="now-viewing">
          <span className="kicker">NOW VIEWING</span>
          <strong className="scene-name">{label}</strong>
          {place ? (
            <div className="action-btns">
              <button className="tour-btn" onClick={() => open(scene)}><RotateCcw size={16} aria-hidden="true" /> Replay scene</button>
              <button className="tour-btn" onClick={() => navigate(`/map?place=${place.slug}`)} aria-label={`Show ${place.name} on map`}><MapPin size={16} aria-hidden="true" /> Show on map</button>
            </div>
          ) : (
            <button className="tour-btn tour-btn-full" onClick={() => open(scene)}><RotateCcw size={16} aria-hidden="true" /> Replay scene</button>
          )}
        </div>

        <div className="nav-row">
          <button className="tour-nav-btn" onClick={() => pick(prevScene.name)}><ArrowLeft size={16} aria-hidden="true" /> Previous</button>
          <button className="tour-nav-btn" onClick={() => pick(nextScene.name)}>Next <ArrowRight size={16} aria-hidden="true" /></button>
        </div>

        <div className="search-wrap">
          <Search size={20} aria-hidden="true" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Lab, hostel, court…"
            aria-label="Search scenes"
          />
          {q.length > 0 && (
            <button type="button" className="clear-btn" onClick={clear} aria-label="Clear search">
              <X size={16} aria-hidden="true" />
            </button>
          )}
          <span className="result-count">{totalResults} {totalResults === 1 ? 'scene' : 'scenes'}</span>
        </div>

        <div className="chip-row" role="group" aria-label="Filter by category">
          <button
            className={`tour-chip ${category === 'All' ? 'chip-active' : ''}`}
            aria-pressed={category === 'All'}
            onClick={() => setCategory('All')}
          >
            All
          </button>
          {TOUR.map((g) => (
            <button
              key={g.title}
              className={`tour-chip ${category === g.title ? 'chip-active' : ''}`}
              aria-pressed={category === g.title}
              onClick={() => setCategory(g.title)}
            >
              {g.title}
            </button>
          ))}
        </div>

        {groups.length > 0 ? (
          <div className="scene-groups">
            {groups.map((g) => (
              <details key={g.title} className="scenes" open={Boolean(needle) || category !== 'All' || g.title === home?.title}>
                <summary>{g.title}<small>{g.scenes.length}</small></summary>
                <ul>
                  {g.scenes.map((s) => (
                    <li key={s.name}>
                      <button
                        ref={s.name === scene ? sceneRef : undefined}
                        className={`tour-scene ${s.name === scene ? 'tour-scene-current' : ''}`}
                        aria-current={s.name === scene ? 'true' : undefined}
                        onClick={() => pick(s.name)}
                      >
                        {s.label}
                        <span className="scene-arrow" aria-hidden="true"><ArrowRight size={14} /></span>
                      </button>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>No scenes match. Try a shorter word or clear the filter.</p>
            {(q.length > 0 || category !== 'All') && (
              <button type="button" className="btn btn-main" onClick={() => { setQ(''); setCategory('All') }}>
                Reset filters
              </button>
            )}
          </div>
        )}

        {document.fullscreenEnabled && (
          <button className="btn" onClick={() => frame.current.requestFullscreen()}><Maximize size={16} /> Full screen</button>
        )}
        <a className="btn" href={sceneUrl(scene)} target="_blank" rel="noreferrer">Open in a new tab <ExternalLink size={16} /></a>
      </section>
    </main>
  )
}
