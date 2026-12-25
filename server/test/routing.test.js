import test from 'node:test'
import assert from 'node:assert/strict'
import { createRouter } from '../src/lib/routing.js'
import { buildCampusData, matchPlaces, withGeometry } from '../src/lib/osm.js'
import { gridNetwork } from './fixtures.js'

const router = createRouter(gridNetwork)

test('takes the shortest path and gives matching turns', () => {
  // Along A-B-C (east, then north) rather than the long way round.
  const r = router.findRoute({ lat: 12.73, lng: 77.709 }, { lat: 12.731, lng: 77.71, name: 'Library' })
  assert.ok(Math.abs(r.distanceM - 220) < 5, `got ${r.distanceM}`)
  assert.deepEqual(r.steps.map((s) => s.type), ['start', 'left', 'arrive'])
  assert.equal(r.steps[0].text, 'Head east on Main Road')
  assert.equal(r.steps.at(-1).text, 'Arrive at Library')
})

test('the reverse route has mirrored turns', () => {
  const r = router.findRoute({ lat: 12.731, lng: 77.71 }, { lat: 12.73, lng: 77.709 })
  assert.deepEqual(r.steps.map((s) => s.type), ['start', 'right', 'arrive'])
})

test('two points on one segment do not detour through its ends', () => {
  const r = router.findRoute({ lat: 12.73, lng: 77.7092 }, { lat: 12.73, lng: 77.7096 })
  assert.ok(Math.abs(r.distanceM - 43) < 3, `got ${r.distanceM}`)
})

test('step distances add up to the path on the network', () => {
  const r = router.findRoute({ lat: 12.73, lng: 77.709 }, { lat: 12.731, lng: 77.71 })
  assert.ok(Math.abs(r.steps.reduce((n, s) => n + s.metres, 0) - r.distanceM) <= 2)
})

test('returns null when a point is far from any path, or there are no paths', () => {
  assert.equal(router.findRoute({ lat: 12.9, lng: 77.6 }, { lat: 12.73, lng: 77.709 }), null)
  assert.equal(createRouter({ nodes: {}, edges: [] }).findRoute({ lat: 1, lng: 1 }, { lat: 1, lng: 1 }), null)
})

const way = (id, nodes, pts, tags) => ({ type: 'way', id, nodes, tags, geometry: pts.map(([lat, lon]) => ({ lat, lon })) })

test('OSM import joins ways at shared nodes and drops isolated or closed paths', () => {
  const { network, dropped } = buildCampusData({ elements: [
    way(1, [1, 2, 3], [[0, 0], [0, 1], [0, 2]], { highway: 'footway' }),
    way(2, [2, 4], [[0, 1], [1, 1]], { highway: 'service' }),
    way(3, [8, 9], [[5, 5], [5, 6]], { highway: 'footway' }),
    way(4, [3, 5], [[0, 2], [0, 3]], { highway: 'footway', access: 'no' }),
  ] })
  assert.equal(network.edges.length, 3)
  assert.equal(dropped, 1)
  assert.equal(network.nodes[5], undefined)
})

test('places match OSM on exact names and aliases only', () => {
  const osm = { elements: [
    { type: 'node', id: 7, lat: 1, lon: 2, tags: { name: 'NESCAFÉ' } },
    { type: 'node', id: 8, lat: 1, lon: 2, tags: { name: 'Law Block Annexe' } },
  ] }
  const r = matchPlaces([{ name: 'Nescafé' }, { name: 'Law Block' }], osm)
  assert.deepEqual([r.matched, r.unmatched], [['Nescafé'], ['Law Block']])
  assert.deepEqual(r.places[0].position, { lat: 1, lng: 2, source: 'osm', osmId: 'node/7' })
})

test('OSM API responses get geometry, and linked places follow their OSM object', () => {
  const osm = withGeometry({ elements: [
    { type: 'node', id: 1, lat: 0, lon: 0 }, { type: 'node', id: 2, lat: 2, lon: 4 },
    { type: 'way', id: 5, nodes: [1, 2, 99], tags: { highway: 'footway' } },
    { type: 'relation', id: 6, members: [], tags: { route: 'bus' } },
  ] })
  assert.equal(osm.elements.length, 3)
  assert.equal(buildCampusData(osm).network.edges.length, 1)
  const linked = [{ name: 'Path', position: { lat: 9, lng: 9, source: 'osm', osmId: 'way/5' } }]
  assert.deepEqual(matchPlaces(linked, osm).places[0].position, { lat: 1, lng: 2, source: 'osm', osmId: 'way/5' })
})
