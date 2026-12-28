import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Building2, GraduationCap, Users, Search, X } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useApi } from '../api'
import Status from '../components/Status'
import { schoolPhoto } from '../schoolPhotos'
import ScrollReveal from '../components/ScrollReveal'

const STAT_ICONS = {
  people: Users,
  departments: Building2,
  programmes: GraduationCap,
}

function CountUp({ value: target, label }) {
  const [displayValue, setDisplayValue] = useState(0)
  const reduced = useReducedMotion()

  useEffect(() => {
    if (reduced || target === 0) {
      setDisplayValue(target)
      return
    }
    let start = 0
    const duration = 900
    const tick = () => {
      const now = Date.now()
      if (!start) start = now
      const progress = Math.min((now - start) / duration, 1)
      setDisplayValue(Math.floor(progress * target))
      if (progress < 1) {
        const id = setTimeout(tick, 16)
        return () => clearTimeout(id)
      }
    }
    tick()
  }, [target, reduced])

  return (
    <div className="schools-total">
      <span className="schools-count">{displayValue}</span>
      <span className="schools-total-label">{label}</span>
    </div>
  )
}

function SchoolCard({ school, view }) {
  const cardRef = useRef(null)
  const [mousePos, setMousePos] = useState({ x: 0.5, y: 0.5 })
  const [isHovered, setIsHovered] = useState(false)
  const reduced = useReducedMotion()

  const handleMouseMove = useCallback((e) => {
    const rect = cardRef.current.getBoundingClientRect()
    setMousePos({
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    })
  }, [])

  const photo = schoolPhoto(school.slug)
  const rotateX = reduced ? 0 : (mousePos.y - 0.5) * -12
  const rotateY = reduced ? 0 : (mousePos.x - 0.5) * 12

  return (
    <motion.article
      layout
      className={`school-card ${view === 'list' ? 'school-card--list' : ''}`}
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="school-card-light" style={{
        opacity: isHovered ? 1 : 0,
      }} />

      <div className="school-card-inner" style={{
        transform: reduced
          ? 'none'
          : `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
      }}>
        <div className="school-card-media">
          {photo ? (
            <img
              src={photo}
              alt=""
              className="school-card-photo"
              loading="lazy"
            />
          ) : (
            <div className="school-card-placeholder" aria-hidden="true" />
          )}
          <Link
            to={`/schools/${school.slug}`}
            className="school-card-explore"
            onClick={(e) => e.stopPropagation()}
          >
            Explore school <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <div className="school-card-body">
          <Link to={`/schools/${school.slug}`} className="school-card-title-link">
            <h3 className="school-card-title">{school.name}</h3>
          </Link>
          <div className="school-card-stats">
            {school.people && (
              <div className="stat-tile" title={`${school.people} people`}>
                <Users size={16} strokeWidth={2} />
                <span>{school.people}</span>
              </div>
            )}
            {school.departments?.length > 0 && (
              <div className="stat-tile" title={`${school.departments.length} departments`}>
                <Building2 size={16} strokeWidth={2} />
                <span>{school.departments.length}</span>
              </div>
            )}
            {school.programs && school.programs > 0 && (
              <div className="stat-tile" title={`${school.programs} programmes`}>
                <GraduationCap size={16} strokeWidth={2} />
                <span>{school.programs}</span>
              </div>
            )}
          </div>
          {school.summary && (
            <p className="school-card-summary clamp">{school.summary}</p>
          )}
        </div>
      </div>
    </motion.article>
  )
}

export default function SchoolsPage() {
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const [view, setView] = useState('grid')
  const schools = useApi('/schools')
  const reduced = useReducedMotion()

  const needle = q.trim().toLowerCase()

  const allSchools = schools.data || []
  const totalSchools = allSchools.length
  const totalPeople = useMemo(
    () => allSchools.reduce((sum, s) => sum + (s.people || 0), 0),
    [allSchools]
  )
  const totalDepartments = useMemo(
    () => allSchools.reduce((sum, s) => sum + (s.departments?.length || 0), 0),
    [allSchools]
  )
  const totalProgrammes = useMemo(
    () => allSchools.reduce((sum, s) => sum + (s.programs || 0), 0),
    [allSchools]
  )

  const shown = useMemo(() => {
    return allSchools.filter((s) => {
      const deptNames = (s.departments || []).map((d) => d.name).join(' ')
      return `${s.name} ${s.summary || ''} ${deptNames}`.toLowerCase().includes(needle)
    })
  }, [allSchools, needle])

  const clear = useCallback(() => setQ(''), [])

  return (
    <main className="schools-page">
      <header className="schools-hero">
        <div className="schools-hero-grid" />
        <div className="schools-hero-glow" />
        <div className="schools-hero-content">
          <h1>Schools and departments</h1>
          <div className="schools-totals">
            <CountUp value={totalSchools} label="schools" />
            <CountUp value={totalPeople} label="people" />
            <CountUp value={totalDepartments} label="departments" />
            <CountUp value={totalProgrammes} label="programmes" />
          </div>
        </div>
      </header>

      <Status request={schools} what="schools" />

      <div className="schools-controls">
        <div className="schools-search">
          <Search size={20} aria-hidden="true" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="School, department or programme…"
            aria-label="Search schools"
          />
          {q.length > 0 && (
            <button type="button" className="schools-clear" onClick={clear} aria-label="Clear search">
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="schools-view-toggle" role="group" aria-label="View mode">
          <button
            className={`schools-view-btn ${view === 'grid' ? 'schools-view-active' : ''}`}
            aria-pressed={view === 'grid'}
            onClick={() => setView('grid')}
          >
            Grid
          </button>
          <button
            className={`schools-view-btn ${view === 'list' ? 'schools-view-active' : ''}`}
            aria-pressed={view === 'list'}
            onClick={() => setView('list')}
          >
            List
          </button>
        </div>
      </div>

      {shown.length > 0 ? (
        <div className={`schools-grid ${view}`}>
          {shown.map((school, i) => (
            <ScrollReveal key={school.slug} delay={i * 0.04} once={!reduced}>
              <SchoolCard school={school} view={view} />
            </ScrollReveal>
          ))}
        </div>
      ) : (
        <div className="schools-empty">
          <p>No schools match. Try a shorter word or clear the filter.</p>
          {q.length > 0 && (
            <button type="button" className="schools-reset-btn" onClick={clear}>
              Reset filters
            </button>
          )}
        </div>
      )}
    </main>
  )
}
