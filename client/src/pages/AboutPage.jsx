import { Link } from 'react-router-dom'
import Photo from '../components/Photo'

// To add a photo, put it in client/public/team/ with the file name used below.
// Until then, the initials are shown.
const team = [
  { name: 'Abhishek Maurya', photo: '/team/abhishek.jpg' },
  { name: 'Shreyas S U', photo: '/team/shreyas.jpg' },
  { name: 'Animesh Sharma', photo: '/team/animesh.jpg' },
]

export default function AboutPage() {
  return (
    <main className="page about">
      <h1>About College Compass</h1>
      <p className="about-lead">
        College Compass helps you find your way around Alliance University’s Central Campus in Anekal, Bengaluru:
        its buildings, its schools and its people. We built it as a team for our Design Project 2.
      </p>

      <section>
        <h2>What inspired us</h2>
        <p>
          A new campus can be confusing. In the first weeks, you ask around to find a block, a department office
          or a faculty member, and visitors and parents face the same problem.
          We wanted one place that answers two simple questions: “Where is it?” and “Who do I meet there?”
        </p>
      </section>

      <section>
        <h2>Why we built it</h2>
        <p>
          We wanted our design project to solve a problem we could see around us and that people could actually use.
          Our goals were to help new students settle in faster, help visitors reach the right building, and make
          schools and faculty easier to look up. It also gave us a chance to work as a team on a complete
          application, from collecting data to designing screens and putting it online.
        </p>
      </section>

      <section>
        <h2>What you can do</h2>
        <ul className="about-list">
          <li><Link to="/map">Explore the campus map</Link> and get walking directions along mapped paths.</li>
          <li><Link to="/tour">Take the 360° tour</Link> and jump from a scene to the map.</li>
          <li><Link to="/schools">Browse the schools</Link>, their departments and programmes.</li>
          <li><Link to="/faculty">Search the faculty directory</Link> by name, role or subject.</li>
        </ul>
      </section>

      <section>
        <h2>How we built it</h2>
        <p>
          The website uses React and Vite, with Leaflet for the map. The server runs on Node.js and Express, with
          MongoDB as the database. Map data comes from OpenStreetMap. The place list, schools and
          faculty list stay readable offline after your first visit.
        </p>
      </section>

      <section>
        <h2>About Alliance University</h2>
        <p>
          Alliance began as a School of Business in 1997 and became South India’s first private university in 2010.
          It is now a multidisciplinary university accredited NAAC A+ and recognised by the UGC, with programmes in
          management, engineering, law, design, liberal arts, sciences and more. Its green campus spans 60 acres
          and includes a 50,000 sq ft library, labs, art studios and sports facilities.
        </p>
        <p><a href="https://www.alliance.edu.in/" target="_blank" rel="noreferrer">Visit alliance.edu.in</a></p>
      </section>

      <section>
        <h2>Our team</h2>
        <ul className="team">
          {team.map((m) => (
            <li key={m.name}>
              <Photo name={m.name} url={m.photo} size={140} />
              <h3>{m.name}</h3>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
