import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ExternalLink, MapPin, Maximize, RotateCcw, Search, X } from 'lucide-react'
import { useApi } from '../api'
import { usePageTitle } from '../usePageTitle'
import { search } from '../search'
import TourStart from '../components/TourStart'
import { useNavigate } from 'react-router-dom'
import { FIRST_SCENE, sceneUrl, TOUR, tourPath } from '../tour'
import { useReducedMotion } from 'motion/react'

/** The part of a tour address that says which scene it is at. */
const mediaOf = (url) => decodeURIComponent(url.match(/#(media[^&]*)/)?.[1] || '')

export default function TourPage() {
  usePageTitle('360° tour')
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('All')
  const scene = params.get('scene') || FIRST_SCENE
  const places = useApi('/places') // only for the "show on map" link, so failures are quiet
  const reduced = useReducedMotion()
  const navigate = useNavigate()

  const frame = useRef(null)
  const [stage, setStage] = useState('loading') // then ready, starting, perhaps again, and open
  // The tour's Start button always goes to the main gate. So it waits at any other scene, and
  // leaving that scene tells us it has started.
  const [firstUrl] = useState(() => sceneUrl(scene === FIRST_SCENE ? 'Parking' : scene))
  const known = useRef(new Set([mediaOf(firstUrl)])) // where the tour is if it hasn't started
  const canMove = useRef(false)
  const shown = useRef(FIRST_SCENE)
  // Changing only the #hash moves the running tour instead of reloading it, and replace()
  // keeps the browser's Back button working for our own pages.
  const open = (name) => {
    if (!canMove.current) return
    shown.current = name
    known.current.add(mediaOf(sceneUrl(name)))
    // The extra value makes the hash new even when returning to the scene picked last.
    frame.current?.contentWindow.location.replace(`${sceneUrl(name)}&visit=${Date.now()}`)
  }
  const latest = useRef(scene)
  useEffect(() => {
    latest.current = scene
    if (shown.current !== scene) open(scene)
  }, [scene])

  useEffect(() => {
    const timers = []
    const after = (ms, run) => timers.push(setTimeout(run, ms))
    let loaded = false
    let running = false
    const reveal = () => { canMove.current = true; setStage('open') }

    // We can't see inside the frame, but the tour answers when asked where it is.
    const ask = setInterval(() => {
      if (loaded && !running) frame.current?.contentWindow.postMessage({ type: 'exportState' }, new URL(firstUrl).origin)
    }, 400)
    const onMessage = ({ source, data }) => {
      if (source !== frame.current?.contentWindow) return
      if (data === 'tourLoaded') {
        loaded = true
        setStage((now) => (now === 'loading' ? 'ready' : now))
      }
      const at = data?.state?.url && mediaOf(data.state.url)
      if (!at || running || known.current.has(at)) return
      running = true
      reveal()
      // Any sooner and the tour's own opening move to the main gate wins.
      after(1800, () => latest.current !== FIRST_SCENE && open(latest.current))
    }
    // Focus moving into the frame means a press. On iPhones the first press can go to the tour's
    // question about motion sensors, so if the tour hasn't started we ask for another.
    const onBlur = () => {
      if (running || document.activeElement !== frame.current) return
      window.removeEventListener('blur', onBlur)
      setStage((now) => (now === 'open' ? now : 'starting'))
      after(3500, () => setStage((now) => (now === 'starting' ? 'again' : now)))
      after(15_000, () => !running && reveal())
    }
    // If the tour never says it has loaded, show it as it is rather than wait for ever.
    after(45_000, () => setStage((now) => { if (now === 'loading') canMove.current = true; return now === 'loading' ? 'open' : now }))
    window.addEventListener('blur', onBlur)
    window.addEventListener('message', onMessage)
    return () => {
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('message', onMessage)
      clearInterval(ask)
      timers.forEach(clearTimeout)
    }
  }, [])

  const pick = (name) => {
    if (name === scene) open(name)
    else setParams({ scene: name }, { replace: true })
  }

  // All scenes in order across groups, for Prev/Next navigation.
  const allScenes = TOUR.flatMap((g) => g.scenes.map((s) => ({ ...s, group: g.title })))

  // Filter groups by category and search.
  const { items: found, close } = search(allScenes, q, (s) => [s.label, s.name, s.group])
  const names = new Set(found.map((s) => s.name))
  const groups = TOUR
    .filter((g) => category === 'All' || g.title === category)
    .map((g) => ({ ...g, scenes: g.scenes.filter((s) => names.has(s.name)) }))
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
      <div className={`map tour-${stage}`}>
        {/* No fullscreen permission: Start would use it to cover the scene list. */}
        <iframe ref={frame} src={firstUrl} title="Alliance University 360° tour" allow="gyroscope; accelerometer" />
        {stage !== 'open' && <TourStart stage={stage} />}
      </div>
      <section className="panel" aria-label="Tour scenes">
        <header className="panel-header">
          <h1>360° tour</h1>
          <p>Drag to look around. Pick a scene here to jump to it.</p>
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
        </div>
        <p className="scene-count" role="status">
          {close ? `No exact match for “${q.trim()}”. These are the closest.` : `${totalResults} ${totalResults === 1 ? 'scene' : 'scenes'}`}
        </p>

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
              <details key={g.title} className="scenes" open={Boolean(q.trim()) || category !== 'All' || g.title === home?.title}>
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
