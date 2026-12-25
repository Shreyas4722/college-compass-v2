# College Compass

Map, walking directions, schools and faculty directory for Alliance University's Central Campus in Anekal, Bengaluru.

- **Home**: one search box for places, departments and people, and a drawing of the campus with walks from the main gate.
- **Map** (`/map`): campus buildings and paths from OpenStreetMap, with a satellite view.
- **Directions**: shortest walking route along mapped paths, with turn-by-turn steps, from any pinned place or your own location.
- **360° tour** (`/tour`): the university's own virtual tour, with a searchable list of scenes linked to the map.
- **Schools** (`/schools`): each school's departments, programmes, vision and mission, head and people.
- **Faculty** (`/faculty`): everyone in the university's directory, with full profiles. Searchable by name, role, subject or university, and filtered by school.
- **Map editor** (`/admin`): pin places by clicking the map or standing at the entrance and using GPS.
- **Offline**: the place list, campus outline, schools and faculty list work after the first visit. Directions, background map images and the 360° tour need a connection.

Links can be shared: `/map?place=library`, `/tour?scene=Moot%20Court`, or `/map?from=main-gate&to=library`.

## Run it locally

You need Node.js 20.19 or later and MongoDB (local, or a free Atlas cluster).

Run these from the project folder (the one that contains `server` and `client`):

```bash
cd server
npm install
cp .env.example .env
npm run dev
```

The API runs at http://localhost:5001 and fills an empty database by itself. `.env` expects MongoDB on your own computer; for Atlas, change `MONGODB_URI`. Set `ADMIN_TOKEN` to edit places at `/admin`.

In a second terminal, from the project folder again:

```bash
cd client
npm install
npm run dev
```

Then open http://localhost:3000.

## Tests

The API tests need a running MongoDB. They use, and then drop, a separate `college_compass_test` database.

```bash
cd server
npm test
```

## Where the data comes from

| File in `server/data` | Source |
| --- | --- |
| `campus-map.geojson`, `network.json` | OpenStreetMap, written by `npm run import:osm` |
| `places.json` | The team's list of places. Names, and which school is in which building, come from the university's [360° tour](https://www.immersivetourz.com/allianceuniversity/index.html). See below for positions |
| `faculty.json`, `schools.json` | The public pages of [alliance.edu.in](https://www.alliance.edu.in/faculties/), written by `npm run import:university` |

Each position records its `source`:

- `osm`: a gate or building in OpenStreetMap, linked by `osmId`.
- `tour`: worked out by triangulating the building labels in the tour's eight aerial panoramas, fitted to the main gate and four building outlines in OpenStreetMap. When a known building was left out of the fit, it landed 15 to 21 m from its true position, so treat these as good to about 25 m. The app labels them as approximate.
- `survey`: pinned by hand at `/admin`. These always win over the other two.

Places without a position are shown as "Not on the map yet" and can't be used for directions.

### Refreshing faculty and schools

```bash
cd server
npm run import:university
```

This takes about ten minutes and rewrites `faculty.json` and `schools.json`. Commit the result. When the server next starts, it sees that the files changed and updates the database: people who left the university's site are removed, while anyone added through the API is kept, along with any office, room, office hours or email you added. Other edits to imported people are overwritten.

The text and photos belong to the university. `client/public/photos` holds small copies of photos from its school pages, and people's photos load from its site.

`npm run seed` reloads everything, including `places.json`. It keeps pins that were set by hand, but it overwrites other edits to those same places.

Map data © OpenStreetMap contributors, available under the [ODbL](https://www.openstreetmap.org/copyright).

## API

| Method and path | What it does |
| --- | --- |
| `GET /api/places?q=&category=` | List or search places |
| `GET /api/places/:slug` | One place |
| `GET /api/schools`, `GET /api/schools/:slug` | Schools, and one school with its departments |
| `GET /api/faculty?q=&school=` | List or search faculty, without the long profiles |
| `GET /api/faculty/:slug` | One person |
| `GET /api/map` | Campus outline as GeoJSON |
| `GET /api/route?from=&to=` | Walking route. Each end is a place slug or `lat,lng` |
| `GET /api/health` | Server and database status |
| `POST`, `PATCH`, `DELETE` on places and faculty | Need `Authorization: Bearer <ADMIN_TOKEN>` |

## Deploy

**API on Render**: root directory `server`, build `npm ci`, start `npm start`. Set `MONGODB_URI`, `ADMIN_TOKEN` and `CORS_ORIGINS`.

**Site on Vercel**: root directory `client`. `client/vercel.json` forwards `/api` to the Render service, so `VITE_API_URL` isn't needed.

Deploy the API first, because the new site can't use the version 1 API. Version 2 uses new collections (`places`, `faculty_members`, `schools`, `data_versions`) and doesn't touch the old ones.

## Roadmap

1. **Pin the remaining 10 places and tighten the approximate ones.** One walk around campus with `/admin` open on a phone covers it. Pin entrances, not the middle of buildings.
2. **Add the names, missing buildings and footpaths to OpenStreetMap**, then run `npm run import:osm` again. This improves the routes.
3. **Add faculty offices.** The API already accepts `placeSlug`, `room` and `officeHours`, and the site shows them. The data has to be collected.
4. **Rooms and floors**, starting with the busiest block: "Room 304, third floor, left from the lift".
5. **QR signs at entrances** that open `/map?from=<place>`, so visitors don't need GPS.
6. **Step-free routes**: record ramps and lifts, and offer routes that avoid stairs.
7. **Per-person editor accounts** in place of the shared admin token, with a history of changes.

## Team

Animesh Sharma, Abhishek Maurya and Shreyas S U. Mentor: Mr. Sumit Kumar. Design Project 1, Alliance University.
