import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Building2, GraduationCap, Users, Search, X } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useApi } from '../api'
import { usePageTitle } from '../usePageTitle'
import { search } from '../search'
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
  const reduced = useReducedMotion()

  const photo = schoolPhoto(school.slug)

  return (
    <motion.article
      layout
      className={`school-card ${view === 'list' ? 'school-card--list' : ''}`}
      whileHover={reduced ? undefined : { y: -6 }}
      transition={{ duration: 0.2 }}
    >
      <div className="school-card-light" />

      <div className="school-card-inner">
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
            {school.people > 0 && (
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
            {school.programs > 0 && (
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
  usePageTitle('Schools and departments')
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const [view, setView] = useState('grid')
  const schools = useApi('/schools')
  const reduced = useReducedMotion()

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

  const places = useApi('/places') // only for the schools' short names, so failures are quiet
  const { items: shown, close } = useMemo(() => search(
    allSchools, q,
    (s) => [s.name, (s.departments || []).map((d) => d.name), places.data?.find((p) => p.slug === s.placeSlug)?.aliases],
    (s) => [s.summary],
  ), [schools.data, places.data, q])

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

      {close && <p className="close-match schools-close" role="status">No exact match for “{q.trim()}”. These are the closest.</p>}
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
