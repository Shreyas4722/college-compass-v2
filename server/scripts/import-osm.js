/**
 * Builds data/campus-map.geojson and data/network.json from OpenStreetMap,
 * and adds positions to data/places.json where a mapped name matches one of ours.
 *
 *   npm run import:osm                   download from the OpenStreetMap API
 *   npm run import:osm -- response.json  use a saved map.json response
 *
 * Map data (c) OpenStreetMap contributors, ODbL.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { buildCampusData, matchPlaces, withGeometry } from '../src/lib/osm.js'

// Covers the campus and the roads right around it.
const BBOX = [77.705, 12.726, 77.712, 12.7335] // west, south, east, north

async function download() {
  const res = await fetch(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${BBOX}`, {
    headers: { 'User-Agent': 'campus-map-importer/2.0' },
  })
  if (!res.ok) throw new Error(`OpenStreetMap returned ${res.status}: ${(await res.text()).slice(0, 300)}`)
  return res.json()
}

const file = process.argv[2]
const osm = withGeometry(file ? JSON.parse(readFileSync(file, 'utf8')) : await download())
const { map, network, dropped } = buildCampusData(osm)
if (!network.edges.length) throw new Error('No walkable paths in the response; nothing was written')

const placesUrl = new URL('../data/places.json', import.meta.url)
const { places, matched, unmatched } = matchPlaces(JSON.parse(readFileSync(placesUrl, 'utf8')), osm)

const save = (name, data, indent) =>
  writeFileSync(new URL(`../data/${name}`, import.meta.url), JSON.stringify(data, null, indent) + '\n')
save('campus-map.geojson', map)
save('network.json', network)
save('places.json', places, 2)

console.log(`${map.features.length} map features, ${network.edges.length} path segments (${dropped} disconnected ones dropped)`)
console.log(`Matched: ${matched.join(', ') || 'none'}`)
console.log(`Still need a pin: ${unmatched.join(', ') || 'none'}`)
