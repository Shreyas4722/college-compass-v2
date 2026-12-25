import { useMemo } from 'react'
import { CATEGORIES } from '../categories'

const WIDTH = 900
const HEIGHT = 760
const PADDING = 70

/** A light drawing of the campus for the home page. It uses the same data as the real map. */
export default function CampusSketch({ campus, places, route }) {
  const pinned = useMemo(() => (places || []).filter((p) => p.position && !p.building), [places])

  const project = useMemo(() => {
    if (!pinned.length) return null
    const lats = pinned.map((p) => p.position.lat)
    const lngs = pinned.map((p) => p.position.lng)
    const [south, north, west, east] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)]
    const squash = Math.cos((south * Math.PI) / 180)
    const scale = Math.min((WIDTH - 2 * PADDING) / ((east - west) * squash), (HEIGHT - 2 * PADDING) / (north - south))
    const left = (WIDTH - (east - west) * squash * scale) / 2
    const top = (HEIGHT - (north - south) * scale) / 2
    return (lng, lat) => [left + (lng - west) * squash * scale, top + (north - lat) * scale]
  }, [pinned])

  const shapes = useMemo(() => {
    if (!campus || !project) return null
    const path = (points, close) => `M${points.map(([lng, lat]) => project(lng, lat).map((n) => n.toFixed(1)).join(' ')).join('L')}${close ? 'Z' : ''}`
    const of = (test) => campus.features.features.filter((f) => test(f.properties, f.geometry.type))
    return {
      grounds: of((p, type) => type === 'Polygon' && p.amenity === 'university').map((f) => path(f.geometry.coordinates[0], true)),
      roads: of((p, type) => type === 'LineString' && p.highway).map((f) => path(f.geometry.coordinates)),
      buildings: of((p, type) => type === 'Polygon' && p.building).map((f) => path(f.geometry.coordinates[0], true)),
    }
  }, [campus, project])

  if (!shapes) return <div className="sketch" />
  const ends = ['from', 'to'].map((end) => pinned.find((p) => p.slug === route?.[end]?.slug)?.position)
  const line = route && [ends[0], ...route.path.map(([lat, lng]) => ({ lat, lng })), ends[1]].filter(Boolean).map(({ lat, lng }) => project(lng, lat).map((n) => n.toFixed(1)).join(' '))
  return (
    <svg className="sketch" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {shapes.grounds.map((d) => <path key={d} d={d} className="sketch-grounds" />)}
      {shapes.roads.map((d) => <path key={d} d={d} className="sketch-road" />)}
      {shapes.buildings.map((d) => <path key={d} d={d} className="sketch-building" />)}
      {pinned.map((p) => {
        const [x, y] = project(p.position.lng, p.position.lat)
        return <circle key={p.slug} cx={x} cy={y} r="7" fill={CATEGORIES[p.category].color} className="sketch-dot" />
      })}
      {line && (
        // The key restarts the drawing animation for each new route.
        <g key={line.join()}>
          <path d={`M${line.join('L')}`} pathLength="1" className="sketch-route" />
          <circle cx={line[0].split(' ')[0]} cy={line[0].split(' ')[1]} r="10" className="sketch-start" />
          <circle cx={line.at(-1).split(' ')[0]} cy={line.at(-1).split(' ')[1]} r="14" className="sketch-end" />
        </g>
      )}
    </svg>
  )
}
