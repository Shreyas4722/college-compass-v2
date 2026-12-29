import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, User, ChevronDown, X, ArrowRight, LayoutGrid, List } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useApi } from '../api'
import { usePageTitle } from '../usePageTitle'
import { search } from '../search'
import Status from '../components/Status'
import ScrollReveal from '../components/ScrollReveal'
import { withoutTitle } from '../names'

const BATCH = 36

/** Counts up from zero to the real total. */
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
    <div className="faculty-total">
      <span className="faculty-count">{displayValue}</span>
      <span className="faculty-total-label">{label}</span>
    </div>
  )
}

/** A styled, keyboard-accessible dropdown (native select underneath). */
function FacultySelect({ value, options, label, onChange }) {
  return (
    <div className="faculty-select-wrap">
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className="faculty-select">
        <option value="">{label}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown size={16} aria-hidden="true" className="faculty-select-chevron" />
    </div>
  )
}

function initialsOf(name) {
  return withoutTitle(name)
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

/** One faculty card: gallery or list. It rests flat and lifts a little on hover. */
function FacultyCard({ person, view }) {
  const [photoFailed, setPhotoFailed] = useState(false)
  const reduced = useReducedMotion()

  const photo = person.photoUrl
  const showInitials = photoFailed || !photo

  return (
    <motion.article
      layout
      className={`faculty-card ${view === 'list' ? 'faculty-card--list' : ''}`}
      whileHover={reduced ? undefined : { y: -6 }}
      transition={{ duration: 0.2 }}
    >
      <div className="faculty-card-light" />

      <div className="faculty-card-inner">
        <div className="faculty-card-media">
          {showInitials ? (
            <div className="faculty-card-placeholder" aria-hidden="true">
              {initialsOf(person.name)}
            </div>
          ) : (
            <img
              src={photo}
              alt=""
              className="faculty-card-photo"
              loading="lazy"
              onError={() => setPhotoFailed(true)}
            />
          )}
        </div>
        <Link to={`/faculty/${person.slug}`} className="faculty-card-view">
          View profile <ArrowRight size={14} aria-hidden="true" />
        </Link>

        <div className="faculty-card-body">
          <h3 className="faculty-card-name"><Link to={`/faculty/${person.slug}`}>{person.name}</Link></h3>
          {person.role && <p className="faculty-card-role">{person.role}</p>}
          <p className="faculty-card-qual clamp">
            {[person.degree, person.university].filter(Boolean).join(', ')}
          </p>
        </div>
      </div>
    </motion.article>
  )
}

export default function FacultyPage() {
  usePageTitle('Faculty')
  const faculty = useApi('/faculty')
  const schools = useApi('/schools')
  const [params, setParams] = useSearchParams()
  const [limit, setLimit] = useState(BATCH)
  const [view, setView] = useState('gallery')
  const reduced = useReducedMotion()

  // In the address, so that coming back from someone's page keeps the search.
  const [q, school, group] = ['q', 'school', 'group'].map((k) => params.get(k) || '')

  const set = (key, value) => {
    setLimit(BATCH)
    setParams((p) => { value ? p.set(key, value) : p.delete(key); return p }, { replace: true })
  }

  const all = useMemo(() => [...(faculty.data || [])].sort((a, b) => withoutTitle(a.name).localeCompare(withoutTitle(b.name))), [faculty.data])
  const schoolOptions = useMemo(() =>
    (schools.data || [])
      .filter((s) => s.people)
      .map((s) => ({ value: s.slug, label: s.name }))
    , [schools.data])
  const groups = useMemo(() => [...new Set(all.map((f) => f.group).filter(Boolean))].map((g) => ({ value: g, label: g })), [all])

  const { items: shown, close } = useMemo(() => search(
    all.filter((f) => (!school || (f.schools || []).includes(school)) && (!group || f.group === group)),
    q, (f) => [f.name], (f) => [f.role, f.degree, f.university],
  ), [all, school, group, q])

  const batch = useMemo(() => shown.slice(0, limit), [shown, limit])

  // Load the next batch when the scroll sentinel comes into view.
  const sentinelRef = useRef(null)
  useEffect(() => {
    if (reduced || limit >= shown.length) return
    const el = sentinelRef.current
    if (!el) return
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && limit < shown.length) {
          setLimit((n) => Math.min(n + BATCH, shown.length))
        }
      })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [limit, shown.length, reduced])

  // Reset the batch whenever the search or filters change.
  useEffect(() => {
    setLimit(BATCH)
  }, [q, school, group])

  const activeFilters = []
  if (q) activeFilters.push({ key: 'q', label: 'Search', value: q })
  if (school) {
    const s = schoolOptions.find((o) => o.value === school)
    activeFilters.push({ key: 'school', label: 'School', value: s ? s.label : school })
  }
  if (group) {
    const g = groups.find((o) => o.value === group)
    activeFilters.push({ key: 'group', label: 'Type', value: g ? g.label : group })
  }

  return (
    <main className="faculty-page">
      {/* Animated header */}
      <header className="faculty-hero">
        <div className="faculty-hero-grid" />
        <div className="faculty-hero-glow" />
        <div className="faculty-hero-content">
          <h1>Faculty</h1>
          <div className="faculty-totals">
            <CountUp value={all.length} label="people" />
          </div>
        </div>
      </header>

      {/* Sticky search & filter bar */}
      <div className="faculty-bar">
        <div className="faculty-bar-inner">
          <div className="faculty-search">
            <Search size={20} aria-hidden="true" />
            <input
              type="search"
              value={q}
              onChange={(e) => set('q', e.target.value)}
              placeholder="Name, subject or university"
              aria-label="Search faculty"
            />
            {q.length > 0 && (
              <button type="button" className="faculty-clear" onClick={() => set('q', '')} aria-label="Clear search">
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
          <FacultySelect value={school} options={schoolOptions} label="School" onChange={(v) => set('school', v)} />
          <FacultySelect value={group} options={groups} label="Type of faculty" onChange={(v) => set('group', v)} />
          <div className="faculty-view-toggle" role="group" aria-label="View mode">
            <button
              className={`faculty-view-btn ${view === 'gallery' ? 'faculty-view-active' : ''}`}
              aria-pressed={view === 'gallery'}
              onClick={() => setView('gallery')}
            >
              <LayoutGrid size={14} aria-hidden="true" /> Gallery
            </button>
            <button
              className={`faculty-view-btn ${view === 'list' ? 'faculty-view-active' : ''}`}
              aria-pressed={view === 'list'}
              onClick={() => setView('list')}
            >
              <List size={14} aria-hidden="true" /> List
            </button>
          </div>
        </div>
      </div>

      {/* Active filter chips */}
      {activeFilters.length > 0 && (
        <div className="faculty-chips">
          {activeFilters.map((f) => (
            <div key={f.key} className="faculty-chip">
              <span>{f.label}: {f.value}</span>
              <button type="button" className="faculty-chip-remove" onClick={(e) => { e.stopPropagation(); set(f.key, '') }} aria-label={`Remove ${f.label} filter`}>
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          ))}
          <button type="button" className="faculty-chip-remove-all" onClick={() => { set('q', ''); set('school', ''); set('group', '') }} aria-label="Clear all filters">
            Clear all
          </button>
        </div>
      )}

      <p className="faculty-result-count" role="status" aria-live="polite">
        {shown.length} {shown.length === 1 ? 'person' : 'people'}
        {shown.length > batch.length && ` • showing ${batch.length}`}
        {close && ` • no exact match for “${q.trim()}”, so these are the closest`}
      </p>

      {shown.length > 0 ? (
        <div className={`faculty-grid ${view}`}>
          {batch.map((person, i) => (
            <ScrollReveal key={person.slug} delay={i * 0.015} once={!reduced}>
              <FacultyCard person={person} view={view} />
            </ScrollReveal>
          ))}
          <div ref={sentinelRef} className="faculty-sentinel" />
        </div>
      ) : (
        <div className="faculty-empty">
          <p>Nobody matches. Try a surname on its own.</p>
          {activeFilters.length > 0 && (
            <button type="button" className="faculty-reset-btn" onClick={() => { set('q', ''); set('school', ''); set('group', '') }}>
              Reset filters
            </button>
          )}
        </div>
      )}

      {/* Back to top */}
      <button type="button" className="faculty-top" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
        <ArrowRight size={18} aria-hidden="true" />
      </button>
    </main>
  )
}
