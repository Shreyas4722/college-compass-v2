import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ExternalLink, MapPin, Maximize, RotateCcw, Search } from 'lucide-react'
import { useApi } from '../api'
import { FIRST_SCENE, sceneUrl, TOUR, tourPath } from '../tour'

export default function TourPage() {
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const scene = params.get('scene') || FIRST_SCENE
  const places = useApi('/places') // only for the "show on map" link, so failures are quiet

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
  const groups = TOUR.map((g) => ({
    ...g,
    scenes: g.scenes.filter((s) => `${g.title} ${s.label} ${s.name}`.toLowerCase().includes(needle)),
  })).filter((g) => g.scenes.length)

  const home = TOUR.find((g) => g.scenes.some((s) => s.name === scene))
  const label = home?.scenes.find((s) => s.name === scene).label || scene
  const place = places.data?.find((p) => !p.building && tourPath(p.tourUrl) === `/tour?scene=${encodeURIComponent(scene)}`)
    || places.data?.find((p) => p.slug === home?.place)

  return (
    <main className="map-page tour-page">
      <div className="map">
        {/* No fullscreen permission: Start would use it to cover the scene list. */}
        <iframe ref={frame} src={firstUrl} title="Alliance University 360° tour" allow="gyroscope; accelerometer" />
      </div>
      <section className="panel" aria-label="Tour scenes">
        <h1>360° tour</h1>
        <p>Press Start in the tour and close its help box, then drag to look around. Pick a scene here to jump to it.</p>
        <div className="tour-now">
          <strong>{label}</strong>
          <button className="link" onClick={() => open(scene)}><RotateCcw size={16} aria-hidden="true" /> Go back to this scene</button>
          {place && <Link to={`/map?place=${place.slug}`}><MapPin size={16} aria-hidden="true" /> {place.name} on the map</Link>}
        </div>
        <label className="search">
          <Search size={20} aria-hidden="true" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Lab, hostel, court…" aria-label="Search scenes" />
        </label>
        <div>
          {groups.map((g) => (
            <details key={`${g.title}-${Boolean(needle)}`} className="scenes" open={Boolean(needle) || g.title === home?.title}>
              <summary>{g.title}<small>{g.scenes.length}</small></summary>
              <ul>
                {g.scenes.map((s) => (
                  <li key={s.name}><button aria-current={s.name === scene} onClick={() => pick(s.name)}>{s.label}</button></li>
                ))}
              </ul>
            </details>
          ))}
          {!groups.length && <p className="notice">No scenes match. Try a shorter word.</p>}
        </div>
        {document.fullscreenEnabled && (
          <button className="btn" onClick={() => frame.current.requestFullscreen()}><Maximize size={16} /> Full screen</button>
        )}
        <a className="btn" href={sceneUrl(scene)} target="_blank" rel="noreferrer">Open in a new tab <ExternalLink size={16} /></a>
      </section>
    </main>
  )
}
