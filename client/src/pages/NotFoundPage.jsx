import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { useApi } from '../api'
import SiteSearch from '../components/SiteSearch'
import { usePageTitle } from '../usePageTitle'

export default function NotFoundPage() {
  usePageTitle('Page not found')
  const places = useApi('/places')
  const schools = useApi('/schools')
  return (
    <main className="page not-found">
      <Compass size={56} strokeWidth={1.5} aria-hidden="true" />
      <h1>Page not found</h1>
      <p>This address doesn’t lead anywhere. Search for what you need, or pick a page below.</p>
      <SiteSearch places={places.data} schools={schools.data} />
      <nav className="actions" aria-label="Main pages">
        <Link className="btn btn-main" to="/">Home</Link>
        <Link className="btn" to="/map">Map</Link>
        <Link className="btn" to="/schools">Schools</Link>
        <Link className="btn" to="/faculty">Faculty</Link>
      </nav>
    </main>
  )
}
