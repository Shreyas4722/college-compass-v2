import { useEffect, useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import L from 'leaflet'
import { CircleMarker, GeoJSON, MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet'
import { CATEGORIES } from '../categories'
import Sign from './Sign'

const OSM = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
const LAYERS = {
  map: { label: 'Map', url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attribution: OSM, maxNativeZoom: 19 },
  satellite: {
    label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: `Imagery &copy; Esri, Maxar, Earthstar Geographics. ${OSM}`,
    maxNativeZoom: 18,
  },
}

// Leaflet wants plain HTML for its icons. Drawing them once here avoids bundling react-dom/server.
function markup(element) {
  const box = document.createElement('div')
  const root = createRoot(box)
  flushSync(() => root.render(element))
  const html = box.innerHTML
  root.unmount()
  return html
}
const makeIcon = (category, size, className) => L.divIcon({
  className,
  html: markup(<Sign category={category} size={size} />),
  iconSize: [size, size],
  iconAnchor: [size / 2, size / 2],
})
const ICONS = Object.fromEntries(Object.keys(CATEGORIES).map((c) => [
  c, { normal: makeIcon(c, 30, 'pin'), active: makeIcon(c, 40, 'pin pin-active') },
]))

function View({ focus, path }) {
  const map = useMap()
  useEffect(() => {
    const animate = !matchMedia('(prefers-reduced-motion: reduce)').matches
    if (path) map.fitBounds(path, { padding: [48, 48], maxZoom: 18, animate })
    else if (focus) map.setView(focus, Math.max(map.getZoom(), 17), { animate })
  }, [map, path, focus?.[0], focus?.[1]])
  // The map's box changes with the layout, which Leaflet does not notice by itself.
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(map.getContainer())
    return () => observer.disconnect()
  }, [map])
  return null
}

function Clicks({ onClick }) {
  useMapEvents({ click: (e) => onClick([e.latlng.lat, e.latlng.lng]) })
  return null
}

export default function CampusMap({ campus, places, selected, onSelect, route, me, focus, draft, onMapClick }) {
  const [layer, setLayer] = useState('map')
  const satellite = layer === 'satellite'
  const base = LAYERS[layer]

  const shapes = useMemo(() => campus && {
    ...campus.features,
    features: campus.features.features.filter((f) => f.geometry.type !== 'Point' && (f.properties.building || f.properties.highway)),
  }, [campus])

  const style = (f) => {
    if (f.properties.building) return { color: satellite ? '#fff' : '#8d7f78', weight: 1, fillColor: '#b9aaa2', fillOpacity: satellite ? 0.1 : 0.35 }
    return { color: satellite ? '#ffe9a8' : '#9b948f', weight: 1.5, opacity: 0.6, fill: false }
  }

  if (!campus) return <div className="map" />
  return (
    <div className="map">
      <MapContainer center={[campus.centre.lat, campus.centre.lng]} zoom={17} minZoom={14} maxZoom={20} className="map-canvas">
        <TileLayer key={layer} url={base.url} attribution={base.attribution} maxNativeZoom={base.maxNativeZoom} maxZoom={20} />
        <GeoJSON key={`shapes-${layer}`} data={shapes} style={style} interactive={false} />
        {route && <Polyline positions={route.path} pathOptions={{ color: '#fff', weight: 9 }} />}
        {route && <Polyline positions={route.path} pathOptions={{ color: '#c2185b', weight: 5 }} />}
        {route && [[route.from, route.path[0]], [route.to, route.path.at(-1)]].map(([end, near], i) => (
          <Polyline key={i} positions={[[end.lat, end.lng], near]} pathOptions={{ color: '#c2185b', weight: 3, dashArray: '2 7' }} />
        ))}
        {places.filter((p) => p.position).map((p) => (
          <Marker
            key={p.slug}
            position={[p.position.lat, p.position.lng]}
            icon={ICONS[p.category][p.slug === selected ? 'active' : 'normal']}
            zIndexOffset={p.slug === selected ? 1000 : 0}
            title={p.name}
            alt={p.name}
            eventHandlers={{ click: () => onSelect?.(p.slug) }}
          >
            <Tooltip direction="top" offset={[0, -16]}>{p.name}</Tooltip>
          </Marker>
        ))}
        {me && <CircleMarker center={me} radius={8} pathOptions={{ color: '#fff', weight: 3, fillColor: '#1a73e8', fillOpacity: 1 }} />}
        {draft && <CircleMarker center={draft} radius={11} pathOptions={{ color: '#c2185b', weight: 4, fillColor: '#fff', fillOpacity: 0.9 }} />}
        <View focus={focus} path={route?.path} />
        {onMapClick && <Clicks onClick={onMapClick} />}
      </MapContainer>
      <div className="layer-switch" role="group" aria-label="Map style">
        {Object.entries(LAYERS).map(([key, l]) => (
          <button key={key} aria-pressed={layer === key} onClick={() => setLayer(key)}>{l.label}</button>
        ))}
      </div>
    </div>
  )
}
