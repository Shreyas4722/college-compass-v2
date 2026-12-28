import { Link } from 'react-router-dom'
import { ArrowRight, Building, Layers, MapPin, Users } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import Photo from '../components/Photo'
import ScrollReveal from '../components/ScrollReveal'

// To add a photo, put it in client/public/team/ with the file name used below.
// Until then, the initials are shown.
const team = [
  { name: 'Abhishek Maurya', usn: '2023BCSE07AED024', photo: '/team/abhishek.jpg' },
  { name: 'Shreyas S U', usn: '2023BCSE07AED045', photo: '/team/shreyas.jpg' },
  { name: 'Animesh Sharma', usn: '2023BCSE07AED048', photo: '/team/animesh.jpg' },
]

const techBadges = ['React', 'Vite', 'Leaflet', 'Node.js', 'Express', 'MongoDB', 'OpenStreetMap']

const features = [
  { title: 'Explore the campus map', icon: MapPin, desc: 'Get walking directions along mapped paths.', href: '/map' },
  { title: 'Take the 360° tour', icon: Layers, desc: 'Jump from a scene to the map.', href: '/tour' },
  { title: 'Browse the schools', icon: Building, desc: 'Departments and programmes.', href: '/schools' },
  { title: 'Search the faculty directory', icon: Users, desc: 'By name, role or subject.', href: '/faculty' },
]

const facts = [
  { label: 'Founded', value: '1997' },
  { label: 'Became a university', value: '2010' },
  { label: 'Accreditation', value: 'NAAC A+' },
  { label: 'Campus size', value: '60 acres' },
  { label: 'Library', value: '50,000 sq ft' },
]

export default function AboutPage() {
  const reduced = useReducedMotion()

  return (
    <main className="page about">
      {/* Cream hero banner */}
      <header className="about-hero">
        <div className="about-hero-content">
          <h1>About College Compass</h1>
          <p className="about-lead">
            College Compass helps you find your way around Alliance University's Central Campus in Anekal, Bengaluru:
            its buildings, its schools and its people. We built it as a team for our Design Project 2.
          </p>
        </div>
      </header>

      {/* Two equal cards: inspired + why */}
      <section className="about-pair">
        <ScrollReveal key="inspired" delay={0} once={!reduced}>
          <div className="about-card">
            <h2>What inspired us</h2>
            <p>
              A new campus can be confusing. In the first weeks, you ask around to find a block, a department office
              or a faculty member, and visitors and parents face the same problem. Much of this information exists,
              but it is spread across the university website, the virtual tour and word of mouth. We wanted one place
              that answers two simple questions: “Where is it?” and “Who do I meet there?”
            </p>
          </div>
        </ScrollReveal>
        <ScrollReveal key="why" delay={0.06} once={!reduced}>
          <div className="about-card">
            <h2>Why we built it</h2>
            <p>
              We wanted our design project to solve a problem we could see around us and that people could actually use.
              Our goals were to help new students settle in faster, help visitors reach the right building, and make
              schools and faculty easier to look up. It also gave us a chance to work as a team on a complete
              application, from collecting data to designing screens and putting it online.
            </p>
          </div>
        </ScrollReveal>
      </section>

      {/* Four clickable cards */}
      <section className="about-features">
        <ScrollReveal once={!reduced}>
          <h2>What you can do</h2>
          <div className="about-feature-grid">
            {features.map((f, i) => (
              <ScrollReveal key={f.title} delay={i * 0.05} once={!reduced}>
                <Link to={f.href} className="about-feature-card">
                  <div className="about-feature-icon">
                    <f.icon size={20} aria-hidden="true" />
                  </div>
                  <h3>{f.title}</h3>
                  <p>{f.desc}</p>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </ScrollReveal>
            ))}
          </div>
        </ScrollReveal>
      </section>

      {/* How we built it + badges */}
      <section className="about-built">
        <ScrollReveal once={!reduced}>
          <div className="about-card">
            <h2>How we built it</h2>
            <p>
              The website uses React and Vite, with Leaflet for the map. The server runs on Node.js and Express, with
              MongoDB as the database. Map data comes from OpenStreetMap, the 360° tour is the university's own, and
              school and faculty details come from the university's public web pages. The place list, schools and
              faculty list stay readable offline after your first visit.
            </p>
            <div className="about-badges">
              {techBadges.map((t) => (
                <span key={t} className="about-badge">{t}</span>
              ))}
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* About Alliance University + fact tiles */}
      <section className="about-alliance">
        <ScrollReveal once={!reduced}>
          <div className="about-card">
            <h2>About Alliance University</h2>
            <p>
              Alliance began as a School of Business in 1997 and became South India's first private university in 2010.
              It is now a multidisciplinary university accredited NAAC A+ and recognised by the UGC, with programmes in
              management, engineering, law, design, liberal arts, sciences and more. Its green campus spans 60 acres
              and includes a 50,000 sq ft library, labs, art studios and sports facilities.
            </p>
            <p><a href="https://www.alliance.edu.in/" target="_blank" rel="noreferrer">Visit alliance.edu.in</a></p>
          </div>
          <div className="about-fact-grid">
            {facts.map((f) => (
              <div key={f.label} className="about-fact-tile">
                <span className="about-fact-value">{f.value}</span>
                <span className="about-fact-label">{f.label}</span>
              </div>
            ))}
          </div>
        </ScrollReveal>
      </section>

      {/* Our team */}
      <section className="about-team">
        <ScrollReveal once={!reduced}>
          <h2>Our team</h2>
          <ul className="team">
            {team.map((m) => (
              <li key={m.usn} className="team-card">
                <Photo name={m.name} url={m.photo} size={140} />
                <h3>{m.name}</h3>
                <p>{m.usn}</p>
              </li>
            ))}
          </ul>
        </ScrollReveal>
      </section>
    </main>
  )
}
