import { Link } from 'react-router-dom'
import Photo from './Photo'

export default function People({ people }) {
  return (
    <ul className="people">
      {people.map((f) => (
        <li key={f.slug}>
          <Photo name={f.name} url={f.photoUrl} />
          <div>
            <h3><Link to={`/faculty/${f.slug}`}>{f.name}</Link></h3>
            {f.role && <p>{f.role}</p>}
            <p className="muted">{[f.degree, f.university].filter(Boolean).join(', ')}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}
