import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowUp, ArrowUpDown, CornerUpLeft, CornerUpRight, ExternalLink, Flag, LocateFixed, Navigation, Rotate3d, Search, Undo2 } from 'lucide-react'
import { useApi } from '../api'
import { CATEGORIES } from '../categories'
import { locate } from '../geolocation'
import { tourPath } from '../tour'
import CampusMap from '../components/CampusMap'
import Sign from '../components/Sign'
import Status from '../components/Status'

const ME = 'me'

/** Schools share a building's position, so only the building gets a pin unless one is selected. */
const onMap = (places, selected) => places.filter((p) =>
  p === selected || (!p.building && p.name !== selected?.building))

/** All state that is worth sharing lives in the URL: ?place=, ?from= and ?to=. */
export default function MapPage() {
  const [params, setParams] = useSearchParams()
  const places = useApi('/places')
  const campus = useApi('/map')
  const [me, setMe] = useState(null)
  const [meError, setMeError] = useState(null)

  const list = places.data || []
  const from = params.get('from') || ''
  const to = params.get('to') || ''
  const directing = params.has('from') || params.has('to')
  const selected = list.find((p) => p.slug === (directing ? to : params.get('place')))

  const start = from === ME ? me && me.at.map((n) => n.toFixed(6)).join(',') : from
  const ready = directing && start && to && from !== to
  const route = useApi(ready ? `/route?${new URLSearchParams({ from: start, to })}` : null)

  const go = (next) => setParams(Object.fromEntries(Object.entries(next).filter(([, v]) => v != null)))
  const useMyLocation = async () => {
    setMeError(null)
    try {
      setMe(await locate())
      go({ from: ME, to })
    } catch (err) {
      setMeError(err.message)
    }
  }

  return (
    <main className="map-page">
      <CampusMap
        campus={campus.data}
        places={onMap(list, selected)}
        selected={selected?.slug}
        onSelect={(slug) => go(directing ? { from, to: slug } : { place: slug })}
        route={route.data}
        me={me?.at}
        focus={selected?.position && [selected.position.lat, selected.position.lng]}
      />
      <section className="panel" aria-label="Places and directions">
        <Status request={places.error ? places : campus.error ? campus : places} what="campus" />
        {places.data && (directing ? (
          <Directions
            places={list} from={from} to={to} me={me} meError={meError} route={route}
            onChange={go} onLocate={useMyLocation}
            onBack={() => go(to ? { place: to } : {})}
          />
        ) : selected ? (
          <PlaceDetails place={selected} onBack={() => go({})} onDirections={() => go({ from: '', to: selected.slug })} />
        ) : (
          <PlaceList places={list} onSelect={(slug) => go({ place: slug })} />
        ))}
      </section>
    </main>
  )
}

function PlaceList({ places, onSelect }) {
  const [q, setQ] = useState('')
  const [category, setCategory] = useState(null)
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return places.filter((p) =>
      (!category || p.category === category) &&
      [p.name, p.building, p.description, ...(p.aliases || [])].join(' ').toLowerCase().includes(needle))
      .sort((a, b) => Boolean(b.position) - Boolean(a.position))
  }, [places, q, category])

  return (
    <>
      <h1>Where to?</h1>
      <label className="search">
        <Search size={20} aria-hidden="true" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Block, food, facility…" aria-label="Search places" />
      </label>
      <div className="chips" role="group" aria-label="Filter by type">
        {Object.entries(CATEGORIES).filter(([key]) => places.some((p) => p.category === key)).map(([key, c]) => (
          <button key={key} className="chip" aria-pressed={category === key} onClick={() => setCategory(category === key ? null : key)}>{c.label}</button>
        ))}
      </div>
      <ul className="place-list">
        {shown.map((p) => (
          <li key={p.slug}>
            <button onClick={() => onSelect(p.slug)}>
              <Sign category={p.category} />
              <span><strong>{p.name}</strong><small>{p.position ? (p.building ? `In ${p.building}` : p.description) : 'Not on the map yet'}</small></span>
            </button>
          </li>
        ))}
      </ul>
      <Link className="btn" to="/tour"><Rotate3d size={18} /> 360° campus tour</Link>
      {!shown.length && <p className="notice">No places match. Try a shorter word or clear the filter.</p>}
    </>
  )
}

function PlaceDetails({ place, onBack, onDirections }) {
  const where = [place.building, place.floor].filter(Boolean).join(', ')
  return (
    <>
      <button className="link" onClick={onBack}><ArrowLeft size={18} /> All places</button>
      <div className="place-head">
        <Sign category={place.category} size={52} />
        <div><h1>{place.name}</h1><p>{where || CATEGORIES[place.category].label}</p></div>
      </div>
      <p>{place.description}</p>
      {place.position
        ? <button className="btn btn-main" onClick={onDirections}><Navigation size={18} /> Directions</button>
        : <p className="callout">We don’t have an exact position for this place yet, so directions aren’t available.</p>}
      {place.position?.source === 'tour' && <p className="muted">The pin is approximate, within about 25 m.</p>}
      {tourPath(place.tourUrl) ? (
        <Link className="btn" to={tourPath(place.tourUrl)}><Rotate3d size={18} /> See it in 360°</Link>
      ) : place.tourUrl && (
        <a className="btn" href={place.tourUrl} target="_blank" rel="noreferrer">See it in 360° <ExternalLink size={16} /></a>
      )}
    </>
  )
}

const STEP_ICONS = {
  start: ArrowUp, straight: ArrowUp, left: CornerUpLeft, right: CornerUpRight,
  'slight-left': CornerUpLeft, 'slight-right': CornerUpRight, 'u-turn': Undo2, arrive: Flag,
}

function Directions({ places, from, to, me, meError, route, onChange, onLocate, onBack }) {
  const pinned = places.filter((p) => p.position)
  const r = route.data
  const options = pinned.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)
  // A shared link can name a place that has no pin.
  const target = places.find((p) => p.slug === to)
  return (
    <>
      <button className="link" onClick={onBack}><ArrowLeft size={18} /> Back</button>
      <h1>Directions</h1>
      <div className="trip">
        <label>From
          <select value={from} onChange={(e) => (e.target.value === ME ? onLocate() : onChange({ from: e.target.value, to }))}>
            <option value="">Choose a starting place</option>
            <option value={ME}>My location</option>
            {options}
          </select>
        </label>
        <label>To
          <select value={to} onChange={(e) => onChange({ from, to: e.target.value })}>
            <option value="">Choose a destination</option>
            {target && !target.position && <option value={to}>{target.name}</option>}
            {options}
          </select>
        </label>
        <button className="icon-btn" aria-label="Swap start and destination" disabled={from === ME} onClick={() => onChange({ from: to, to: from })}><ArrowUpDown size={20} /></button>
      </div>
      {(from !== ME || !me) && <button className="btn" onClick={onLocate}><LocateFixed size={18} /> Start from my location</button>}
      {meError && <p className="callout" role="alert">{meError}</p>}
      {from && from === to && <p className="callout">You’re already there. Choose a different destination.</p>}
      {from === ME && me?.accuracy > 50 && <p className="callout">Your position is only accurate to about {me.accuracy} m.</p>}
      <Status request={route} what="route" />
      {r && (
        <div aria-live="polite">
          <p className="trip-total"><strong>{r.durationMin} min</strong> {r.distanceM} m on foot</p>
          <ol className="steps">
            {r.steps.map((s, i) => {
              const Icon = STEP_ICONS[s.type]
              return (
                <li key={i}><Icon size={22} aria-hidden="true" /><span>{s.text}</span>{s.metres > 0 && <small>{s.metres} m</small>}</li>
              )
            })}
          </ol>
          {r.access.startM + r.access.endM > 40 && (
            <p className="callout">The dotted parts of the line aren’t on a mapped path. Follow the signs there.</p>
          )}
        </div>
      )}
    </>
  )
}
