// The technical half of the About page. Edit the lists below to change the text.
const flow = [
  ['Visitor', 'Browser on a phone or laptop'],
  ['Frontend on Vercel', 'React app: pages, search and the Leaflet map'],
  ['Backend API on Render', 'Node.js and Express: checks requests and finds routes'],
  ['Database', 'MongoDB: places, schools and faculty'],
]

// [name, what it is, how we use it, why we use it]
const stack = {
  'Frontend (what you see)': [
    ['React', 'A JavaScript library for building interfaces from components.', 'Every page, such as Map or Faculty, is built from reusable components.', 'We write a piece once, such as a photo or a search box, and reuse it.'],
    ['Vite', 'A development server and build tool.', 'It runs the site while we code and bundles it for release.', 'It starts quickly and shows changes almost at once.'],
    ['React Router', 'Page navigation inside a single-page application (SPA).', 'It maps addresses such as /map and /faculty to pages without a full reload.', 'Navigation feels fast, and a link can point to one place or route.'],
    ['Leaflet and React Leaflet', 'Libraries for interactive maps.', 'They draw the map tiles, building shapes, pins, your position and the route.', 'Free, lightweight and needs no paid map key.'],
    ['CSS and Fontsource', 'Styling and self-hosted fonts.', 'A responsive layout, the maroon and gold theme, DM Sans and Cormorant Garamond.', 'The site works on phones and looks consistent.'],
    ['Lucide', 'An icon library.', 'Icons for search, directions, menu and so on.', 'Clear icons in one style.'],
    ['PWA (vite-plugin-pwa)', 'A Progressive Web App uses a service worker to cache files.', 'It saves the app, place list, map outline, schools and faculty list on your device.', 'Those stay readable on a weak or missing network.'],
  ],
  'Backend (behind the screen)': [
    ['Node.js', 'Runs JavaScript on a server.', 'It runs our API and data import scripts.', 'One language for frontend and backend.'],
    ['Express', 'A web framework for Node.js.', 'It defines our REST API endpoints for places, schools, faculty, map and routes.', 'Simple and widely used.'],
    ['MongoDB and Mongoose', 'A document (NoSQL) database, and a library that defines schemas for it.', 'Collections store places, faculty, schools and the data version.', 'School and faculty records are nested and vary, which documents handle well.'],
    ['Zod', 'Input validation.', 'It checks search, route and edit requests before they are used.', 'Bad data is rejected with a clear message.'],
  ],
  'Security and performance': [
    ['Helmet', 'Sets protective HTTP headers.', 'Applied to every API response.', 'Reduces common web attacks.'],
    ['CORS', 'Controls which websites may call an API from a browser.', 'Only our listed site addresses are allowed.', 'Stops other websites using the API from a visitor’s browser.'],
    ['Rate limiting', 'A cap on requests per minute.', '600 requests a minute, and 60 for edits.', 'Protects the server from flooding and password guessing.'],
    ['Admin token', 'A secret Bearer token, compared as SHA-256 hashes in constant time.', 'Needed to add, change or delete data.', 'Anyone can read, only the team can edit.'],
    ['Compression', 'Shrinks responses.', 'Applied to API replies.', 'Pages load faster on mobile data.'],
  ],
  'Tools and hosting': [
    ['Git and GitHub', 'Version control and code hosting.', 'The team shares code and keeps its history.', 'We can work together and undo mistakes.'],
    ['Vercel', 'Hosting for frontends.', 'Serves the website and forwards /api requests to the backend.', 'Easy deployment from the repository.'],
    ['Render', 'Hosting for servers.', 'Runs the Express API.', 'Simple hosting for a Node.js service.'],
    ['node:test and Supertest', 'Automated testing tools.', 'They test the API, database connection and routing.', 'We catch breakages before releasing.'],
  ],
}

const routing = [
  ['Path network', 'Walkable paths from OpenStreetMap become a graph: junctions and points are nodes, path pieces are edges.'],
  ['Snapping', 'Your start and destination are joined to the nearest mapped path, up to 300 m away.'],
  ['Campus boundary', 'A point-in-polygon check tells whether you are inside the campus. Walks between campus places stay inside.'],
  ['Shortest path', 'Dijkstra’s algorithm finds the shortest way through the graph. Distances use the haversine formula, which allows for the Earth’s curve.'],
  ['Directions', 'Changes in compass bearing become “turn left” or “bear right”. Time assumes a walking speed of 4.7 km/h.'],
]

const data = [
  ['Map and paths', 'Imported from OpenStreetMap by a script and saved as GeoJSON and a path network. Only the largest connected set of paths is kept.'],
  ['Schools and faculty', 'A script reads the public pages of alliance.edu.in (web scraping) and saves them as JSON. The server updates the database when these files change.'],
  ['Place positions', 'Taken from OpenStreetMap, pinned by hand in our map editor, or estimated by triangulation from the aerial 360° views. Estimates are good to about 25 m and marked approximate.'],
  ['360° tour and satellite view', 'The university’s tour is embedded in an iframe. Satellite imagery comes from Esri.'],
]

const terms = [
  ['API', 'The set of requests the website can send to the server.'],
  ['REST', 'An API style using web addresses and methods such as GET, POST, PATCH and DELETE.'],
  ['JSON / GeoJSON', 'Text formats for data, and for map shapes.'],
  ['Schema', 'The expected fields of a database record.'],
  ['Service worker', 'A browser script that caches files for offline use.'],
  ['Geolocation', 'The browser feature that reads your position, only with your permission.'],
  ['Deployment', 'Publishing the app on servers so others can use it.'],
]

const Pairs = ({ items }) => (
  <dl className="pairs">
    {items.map(([term, text]) => (
      <div key={term}><dt>{term}</dt><dd>{text}</dd></div>
    ))}
  </dl>
)

export default function HowItWorks() {
  return (
    <>
      <section>
        <h2>System architecture</h2>
        <p>The project has three layers: a frontend, a backend API and a database.</p>
        <ol className="arch" aria-label="How a request travels">
          {flow.map(([title, text]) => (
            <li key={title}><strong>{title}</strong><span>{text}</span></li>
          ))}
        </ol>
        <p>Requests travel down this chain and answers travel back up. The browser also loads map images from OpenStreetMap and Esri, and the 360° tour, directly.</p>
        <p><strong>Example:</strong> when you ask for directions, the browser sends <code>/api/route?from=main-gate&amp;to=library</code>. Vercel forwards it to Render, the server looks up both places in MongoDB, calculates the walk and returns it as JSON, and Leaflet draws the line.</p>
      </section>

      <section>
        <h2>Technology we used</h2>
        {Object.entries(stack).map(([group, items]) => (
          <div key={group}>
            <h3 className="stack-title">{group}</h3>
            <ul className="stack">
              {items.map(([name, what, how, why]) => (
                <li key={name}>
                  <h4>{name}</h4>
                  <p><b>What:</b> {what}</p>
                  <p><b>How:</b> {how}</p>
                  <p><b>Why:</b> {why}</p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section><h2>How directions work</h2><Pairs items={routing} /></section>
      <section><h2>Where the data comes from</h2><Pairs items={data} /></section>
      <section><h2>Terms in simple words</h2><Pairs items={terms} /></section>

      <section>
        <h2>Limits and next steps</h2>
        <p>Some places are not pinned yet and some pins are approximate. Routes depend on the paths mapped in OpenStreetMap. Next, we want to pin the remaining places, add faculty offices, rooms and floors, QR signs at entrances and step-free routes.</p>
      </section>
    </>
  )
}
