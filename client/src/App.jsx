import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import HomePage from './pages/HomePage'

const MapPage = lazy(() => import('./pages/MapPage'))
const TourPage = lazy(() => import('./pages/TourPage'))
const SchoolsPage = lazy(() => import('./pages/SchoolsPage'))
const SchoolPage = lazy(() => import('./pages/SchoolPage'))
const FacultyPage = lazy(() => import('./pages/FacultyPage'))
const PersonPage = lazy(() => import('./pages/PersonPage'))
const AboutPage = lazy(() => import('./pages/AboutPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))
const AdminPage = lazy(() => import('./pages/AdminPage'))

function Header() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => { setOpen(false); window.scrollTo(0, 0) }, [pathname])
  return (
    <header className="topbar" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <Link to="/" className="brand"><img src="/icon.svg" alt="" width="30" height="30" />College Compass</Link>
      <button className="menu-btn" aria-expanded={open} aria-controls="main-nav" aria-label="Menu" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      <nav id="main-nav" aria-label="Main" className={open ? 'open' : ''}>
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/map">Map</NavLink>
        <NavLink to="/tour">360° tour</NavLink>
        <NavLink to="/schools">Schools</NavLink>
        <NavLink to="/faculty">Faculty</NavLink>
        <NavLink to="/about">About</NavLink>
      </nav>
    </header>
  )
}

export default function App() {
  return (
    <div className="app">
      <Header />
      <Suspense fallback={<p className="notice page">Loading…</p>}>
          <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/tour" element={<TourPage />} />
          <Route path="/schools" element={<SchoolsPage />} />
          <Route path="/schools/:slug" element={<SchoolPage />} />
          <Route path="/faculty" element={<FacultyPage />} />
          <Route path="/faculty/:slug" element={<PersonPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/admin" element={<AdminPage />} />
          {/* v1 addresses, then anything unknown */}
          <Route path="/navigate" element={<Navigate to="/map" replace />} />
          <Route path="/search" element={<Navigate to="/map" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </div>
  )
}
