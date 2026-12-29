import { useState } from 'react'
import { usePageTitle } from '../usePageTitle'
import { Check, LocateFixed } from 'lucide-react'
import { api, useApi } from '../api'
import { CATEGORIES } from '../categories'
import { locate } from '../geolocation'
import CampusMap from '../components/CampusMap'
import Sign from '../components/Sign'
import Status from '../components/Status'

const KEY = 'compass-admin-token'

export default function AdminPage() {
  usePageTitle('Edit pins')
  const [token, setToken] = useState(() => sessionStorage.getItem(KEY) || '')
  if (!token) return <SignIn onDone={(t) => { sessionStorage.setItem(KEY, t); setToken(t) }} />
  return <PinEditor token={token} onSignOut={() => { sessionStorage.removeItem(KEY); setToken('') }} />
}

function SignIn({ onDone }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState(null)
  const submit = async (e) => {
    e.preventDefault()
    try {
      await api('/admin/check', { token: value })
      onDone(value)
    } catch (err) {
      setError(err.message)
    }
  }
  return (
    <main className="page prose">
      <h1>Edit the map</h1>
      <form onSubmit={submit} className="stack">
        <label>Admin token
          <input type="password" value={value} onChange={(e) => setValue(e.target.value)} autoComplete="current-password" required />
        </label>
        {error && <p className="callout" role="alert">{error}</p>}
        <button className="btn btn-main">Continue</button>
      </form>
    </main>
  )
}

function PinEditor({ token, onSignOut }) {
  const places = useApi('/places')
  const campus = useApi('/map')
  const [changes, setChanges] = useState({}) // saved this visit, by slug
  const [slug, setSlug] = useState(null)
  const [draft, setDraft] = useState(null)
  const [found, setFound] = useState(null) // last GPS fix. Only this moves the map, clicks don't.
  const [message, setMessage] = useState(null)
  const [adding, setAdding] = useState({ name: '', category: 'academic' })

  const base = places.data || []
  const list = [...base.map((p) => changes[p.slug] || p), ...Object.values(changes).filter((c) => !base.some((p) => p.slug === c.slug))]
    .sort((a, b) => Boolean(a.position) - Boolean(b.position) || a.name.localeCompare(b.name))
  const place = list.find((p) => p.slug === slug)

  const run = async (work) => {
    setMessage(null)
    try { await work() } catch (err) { setMessage(err.message) }
  }
  const select = (next) => { setSlug(next); setDraft(null); setFound(null); setMessage(null) }
  const keep = (saved) => setChanges((c) => ({ ...c, [saved.slug]: saved }))

  const save = () => run(async () => {
    keep(await api(`/places/${slug}`, { method: 'PATCH', token, body: JSON.stringify({ position: { lat: draft[0], lng: draft[1] } }) }))
    setDraft(null)
    setFound(null)
    places.reload() // schools move with their building
    setMessage(`Saved ${place.name}.`)
  })
  const gps = () => run(async () => {
    const { at, accuracy } = await locate()
    setDraft(at)
    setFound(at)
    setMessage(`Accurate to about ${accuracy} m. Click the map to adjust it.`)
  })
  const add = (e) => {
    e.preventDefault()
    run(async () => {
      const saved = await api('/places', { method: 'POST', token, body: JSON.stringify(adding) })
      keep(saved)
      setAdding({ ...adding, name: '' })
      select(saved.slug)
    })
  }

  return (
    <main className="map-page">
      <CampusMap
        campus={campus.data} places={list} selected={slug} onSelect={select} draft={draft}
        focus={found || (place?.position && [place.position.lat, place.position.lng])}
        onMapClick={slug ? setDraft : undefined}
      />
      <section className="panel" aria-label="Edit places">
        <Status request={places.error ? places : campus.error ? campus : places} what="places" />
        <h1>Edit the map</h1>
        <p>{list.filter((p) => p.position).length} of {list.length} places are pinned.</p>
        {place ? (
          <div className="callout stack">
            <strong>{place.name}</strong>
            <span>Click its entrance on the map, or stand there and use your location.</span>
            <button className="btn" onClick={gps}><LocateFixed size={18} /> Use my location</button>
            <button className="btn btn-main" onClick={save} disabled={!draft}><Check size={18} /> Save pin</button>
          </div>
        ) : <p>Choose a place to pin it.</p>}
        {message && <p role="status">{message}</p>}
        <ul className="place-list">
          {list.map((p) => (
            <li key={p.slug}>
              <button onClick={() => select(p.slug)} aria-current={p.slug === slug}>
                <Sign category={p.category} />
                <span><strong>{p.name}</strong><small>{!p.position ? 'Needs a pin' : { osm: 'From OpenStreetMap', tour: 'Approximate, from the 360° tour', survey: 'Pinned by hand' }[p.position.source]}</small></span>
              </button>
            </li>
          ))}
        </ul>
        <form className="stack" onSubmit={add}>
          <h2>Add a place</h2>
          <label>Name<input value={adding.name} onChange={(e) => setAdding({ ...adding, name: e.target.value })} required minLength={2} /></label>
          <label>Type
            <select value={adding.category} onChange={(e) => setAdding({ ...adding, category: e.target.value })}>
              {Object.entries(CATEGORIES).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}
            </select>
          </label>
          <button className="btn">Add place</button>
        </form>
        <button className="link" onClick={onSignOut}>Sign out</button>
      </section>
    </main>
  )
}
