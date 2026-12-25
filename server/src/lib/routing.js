import { bearing, distance, distanceToRing, isInside, projectOnSegment } from './geo.js'

const WALK_M_PER_MIN = 78 // 4.7 km/h
const MAX_SNAP_M = 300
const GPS_SLACK_M = 15 // someone just inside the wall can seem to be just outside it

/**
 * network: { nodes: { id: [lng, lat] }, edges: [{ a, b, name?, kind }] }
 * boundary: the campus wall, as a closed ring of [lng, lat]. Without one, every path is treated alike.
 * Returns { findRoute(from, to) } where from/to are { lat, lng, name?, onCampus? }.
 *
 * Some roads outside run right along the wall. So a place on campus only ever joins a campus
 * path, a walk between two of them never leaves campus, and a walk from outside has to come in
 * along a road that crosses the boundary.
 */
export function createRouter(network, boundary) {
  const nodes = new Map(Object.entries(network.nodes).map(([id, [lng, lat]]) => [id, { lat, lng }]))
  const edges = network.edges.map((e) => ({ ...e, a: String(e.a), b: String(e.b) }))
  const graph = new Map([...nodes.keys()].map((id) => [id, []]))
  const within = (p) => !boundary || isInside(p, boundary)
  const campusNodes = new Set([...nodes].filter(([, p]) => within(p)).map(([id]) => id))
  const onCampus = (edge) => campusNodes.has(edge.a) && campusNodes.has(edge.b)
  const link = (g, a, b, metres, edge) => {
    g.get(a).push({ to: b, metres, edge })
    g.get(b).push({ to: a, metres, edge })
  }
  for (const e of edges) link(graph, e.a, e.b, distance(nodes.get(e.a), nodes.get(e.b)), e)

  function snap(p, inside) {
    let best = null
    for (const edge of edges) {
      if (onCampus(edge) !== inside) continue
      const point = projectOnSegment(p, nodes.get(edge.a), nodes.get(edge.b))
      const gap = distance(p, point)
      if (!best || gap < best.gap) best = { edge, point: { lat: point.lat, lng: point.lng }, t: point.t, gap }
    }
    return best && best.gap <= MAX_SNAP_M ? best : null
  }

  function findRoute(from, to) {
    const [fromInside, toInside] = [from, to].map((p) => p.onCampus || within(p) || distanceToRing(p, boundary) <= GPS_SLACK_M)
    const start = snap(from, fromInside)
    const end = snap(to, toInside)
    if (!start || !end) return null

    // Overlay the two snapped points on the graph for this request only.
    const extra = new Map([['start', []], ['end', []]])
    const at = (id) => (id === 'start' ? start.point : id === 'end' ? end.point : nodes.get(id))
    const join = (a, b, edge) => {
      const metres = distance(at(a), at(b))
      for (const [x, y] of [[a, b], [b, a]]) {
        if (!extra.has(x)) extra.set(x, [])
        extra.get(x).push({ to: y, metres, edge })
      }
    }
    join('start', start.edge.a, start.edge)
    join('start', start.edge.b, start.edge)
    join('end', end.edge.a, end.edge)
    join('end', end.edge.b, end.edge)
    if (start.edge === end.edge) join('start', 'end', start.edge)

    const dist = new Map([['start', 0]])
    const prev = new Map()
    const queue = new Set(['start'])
    const done = new Set()
    while (queue.size) {
      let u = null
      for (const id of queue) if (u === null || dist.get(id) < dist.get(u)) u = id
      queue.delete(u)
      if (u === 'end') break
      done.add(u)
      for (const n of [...(graph.get(u) || []), ...(extra.get(u) || [])]) {
        if (done.has(n.to) || (fromInside && toInside && !onCampus(n.edge))) continue
        const d = dist.get(u) + n.metres
        if (d < (dist.get(n.to) ?? Infinity)) {
          dist.set(n.to, d)
          prev.set(n.to, { from: u, edge: n.edge })
          queue.add(n.to)
        }
      }
    }
    if (!dist.has('end')) return null

    const legs = []
    for (let id = 'end'; id !== 'start'; id = prev.get(id).from) {
      const { from: f, edge } = prev.get(id)
      legs.unshift({ a: at(f), b: at(id), edge })
    }
    const metres = start.gap + dist.get('end') + end.gap
    return {
      distanceM: Math.round(metres),
      durationMin: Math.max(1, Math.round(metres / WALK_M_PER_MIN)),
      path: [start.point, ...legs.map((l) => l.b)].map((p) => [p.lat, p.lng]),
      // Straight-line links between each place and the nearest mapped path.
      access: { startM: Math.round(start.gap), endM: Math.round(end.gap) },
      steps: buildSteps(legs, from, to),
    }
  }

  return { findRoute, size: { nodes: nodes.size, edges: edges.length } }
}

const POINTS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']
const compass = (deg) => POINTS[Math.round(deg / 45) % 8]

function turnFor(delta) {
  const side = delta > 0 ? 'right' : 'left'
  const size = Math.abs(delta)
  if (size < 35) return null
  if (size < 60) return { type: `slight-${side}`, text: `Bear ${side}` }
  if (size < 150) return { type: side, text: `Turn ${side}` }
  return { type: 'u-turn', text: 'Turn around' }
}

const surface = (edge) => edge.name || (edge.kind === 'steps' ? 'the steps' : '')

export function buildSteps(legs, from, to) {
  const steps = []
  let last = null
  for (const leg of legs) {
    const metres = distance(leg.a, leg.b)
    if (metres < 0.5) continue
    const heading = bearing(leg.a, leg.b)
    const on = surface(leg.edge)
    const along = on && on !== last?.on ? (leg.edge.kind === 'steps' ? ' and take the steps' : ` onto ${on}`) : ''
    if (!last) {
      steps.push({ type: 'start', text: `Head ${compass(heading)}${on ? ` on ${on}` : ''}`, metres, at: [leg.a.lat, leg.a.lng] })
    } else {
      const delta = ((heading - last.heading + 540) % 360) - 180
      const turn = turnFor(delta)
      if (turn) steps.push({ type: turn.type, text: turn.text + along, metres, at: [leg.a.lat, leg.a.lng] })
      else if (on && on !== last.on) steps.push({ type: 'straight', text: `Continue${along}`, metres, at: [leg.a.lat, leg.a.lng] })
      else steps.at(-1).metres += metres
    }
    last = { heading, on }
  }
  steps.push({ type: 'arrive', text: `Arrive at ${to.name || 'your destination'}`, metres: 0, at: [to.lat, to.lng] })
  return steps.map((s) => ({ ...s, metres: Math.round(s.metres) }))
}
