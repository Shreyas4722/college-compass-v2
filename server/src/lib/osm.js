const WALKABLE = new Set([
  'footway', 'path', 'pedestrian', 'steps', 'corridor', 'service', 'living_street', 'track',
  'residential', 'unclassified', 'tertiary', 'secondary', 'primary', 'cycleway',
])
const KEEP = ['name', 'building', 'amenity', 'leisure', 'shop', 'highway', 'landuse', 'natural', 'barrier', 'sport']

const pick = (tags) => Object.fromEntries(KEEP.filter((k) => tags[k]).map((k) => [k, tags[k]]))
const coords = (geometry) => geometry.map((p) => [p.lon, p.lat])
const walkable = (t) =>
  WALKABLE.has(t.highway) && t.foot !== 'no' && (t.access !== 'no' || t.foot === 'yes')

/** The OSM API lists nodes separately. This puts coordinates and bounds on each way and relation. */
export function withGeometry(osm) {
  const nodes = new Map(osm.elements.filter((e) => e.type === 'node').map((n) => [n.id, n]))
  const place = (el, geometry) => {
    if (!geometry.length) return el
    const lats = geometry.map((p) => p.lat)
    const lons = geometry.map((p) => p.lon)
    const bounds = { minlat: Math.min(...lats), maxlat: Math.max(...lats), minlon: Math.min(...lons), maxlon: Math.max(...lons) }
    return { ...el, geometry, bounds }
  }
  const ways = new Map(osm.elements.filter((e) => e.type === 'way').map((w) => {
    const ids = w.nodes.filter((id) => nodes.has(id)) // ways can run past the edge of the download
    return [w.id, place({ ...w, nodes: ids }, ids.map((id) => ({ lat: nodes.get(id).lat, lon: nodes.get(id).lon })))]
  }))
  const elements = osm.elements
    // Bus routes, boundaries and the like are relations too, and are not wanted here.
    .filter((e) => e.type !== 'relation' || e.tags?.building)
    .map((e) => {
      if (e.type === 'way') return ways.get(e.id)
      if (e.type !== 'relation') return e
      const members = e.members.map((m) => ({ ...m, geometry: ways.get(m.ref)?.geometry }))
      return { ...place(e, members.filter((m) => m.role === 'outer').flatMap((m) => m.geometry || [])), members }
    })
  return { elements }
}

export function buildCampusData(osm) {
  const features = []
  const nodes = {}
  const edges = []

  for (const el of osm.elements) {
    const tags = el.tags || {}
    if (el.type === 'node') {
      if (tags.name || tags.barrier === 'gate') {
        features.push(feature(el, { type: 'Point', coordinates: [el.lon, el.lat] }))
      }
      continue
    }
    if (el.type === 'relation') {
      const rings = (role) => el.members.filter((m) => m.role === role && m.geometry).map((m) => coords(m.geometry)).filter(closed)
      const outer = rings('outer')
      // With several outlines we can't tell which one a courtyard belongs to, so draw them solid.
      if (outer.length === 1) features.push(feature(el, { type: 'Polygon', coordinates: [outer[0], ...rings('inner')] }))
      else if (outer.length) features.push(feature(el, { type: 'MultiPolygon', coordinates: outer.map((r) => [r]) }))
      continue
    }
    const line = coords(el.geometry || [])
    if (line.length < 2) continue
    if (tags.highway && !(tags.area === 'yes')) {
      features.push(feature(el, { type: 'LineString', coordinates: line }))
      if (!walkable(tags) || !el.nodes) continue
      el.nodes.forEach((id, i) => {
        nodes[id] = line[i]
        if (i) edges.push({ a: String(el.nodes[i - 1]), b: String(id), kind: tags.highway, ...(tags.name && { name: tags.name }) })
      })
    } else if (closed(line)) {
      features.push(feature(el, { type: 'Polygon', coordinates: [line] }))
    }
  }

  const main = largestComponent(edges)
  const kept = edges.filter((e) => main.has(e.a))
  return {
    map: { type: 'FeatureCollection', attribution: '© OpenStreetMap contributors (ODbL)', features },
    network: { nodes: Object.fromEntries(Object.entries(nodes).filter(([id]) => main.has(id))), edges: kept },
    dropped: edges.length - kept.length,
  }
}

const closed = (l) => l.length > 3 && l[0][0] === l.at(-1)[0] && l[0][1] === l.at(-1)[1]
const feature = (el, geometry) => ({
  type: 'Feature',
  properties: { id: `${el.type}/${el.id}`, ...pick(el.tags || {}) },
  geometry,
})

/** Routes can only cross connected paths, so isolated fragments are left out. */
function largestComponent(edges) {
  const next = new Map()
  for (const { a, b } of edges) {
    for (const [x, y] of [[a, b], [b, a]]) next.set(x, [...(next.get(x) || []), y])
  }
  let best = new Set()
  const seen = new Set()
  for (const root of next.keys()) {
    if (seen.has(root)) continue
    const group = new Set([root])
    const stack = [root]
    while (stack.length) for (const n of next.get(stack.pop())) if (!group.has(n)) { group.add(n); stack.push(n) }
    group.forEach((n) => seen.add(n))
    if (group.size > best.size) best = group
  }
  return best
}

const norm = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

function centre(el) {
  if (el.type === 'node') return { lat: el.lat, lng: el.lon }
  const b = el.bounds
  return b && { lat: (b.minlat + b.maxlat) / 2, lng: (b.minlon + b.maxlon) / 2 }
}

/**
 * A place already tied to an OSM object is refreshed from it. Otherwise only an
 * exact name or alias counts: a wrong pin is worse than a missing one.
 */
export function matchPlaces(places, osm) {
  const named = new Map()
  for (const el of osm.elements) {
    if (el.tags?.name && !el.tags.highway && centre(el)) named.set(norm(el.tags.name), el)
  }
  const byId = new Map(osm.elements.map((el) => [`${el.type}/${el.id}`, el]))
  const matched = []
  const unmatched = []
  const out = places.map((place) => {
    const linked = byId.get(place.position?.osmId)
    const el = (linked && centre(linked) ? linked : null) || [place.name, ...(place.aliases || [])].map((n) => named.get(norm(n))).find(Boolean)
    if (el) {
      matched.push(place.name)
      return { ...place, position: { ...centre(el), source: 'osm', osmId: `${el.type}/${el.id}` } }
    }
    if (!place.position) unmatched.push(place.name)
    return place
  })
  return { places: out, matched, unmatched }
}
