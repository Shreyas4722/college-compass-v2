import { useState } from 'react'
import { withoutTitle } from '../names'

const initials = (name) => withoutTitle(name).split(/\s+/).slice(0, 2).map((w) => w[0]).join('')

/** A person's photo from the university's website, or their initials if there isn't one. */
export default function Photo({ name, url, size = 72 }) {
  const [failed, setFailed] = useState(false)
  const box = { width: size, height: size, fontSize: size / 3 }
  if (failed || !url) return <span className="photo" style={box} aria-hidden="true">{initials(name)}</span>
  return <img className="photo" style={box} src={url} alt="" loading="lazy" width={size} height={size} referrerPolicy="no-referrer" onError={() => setFailed(true)} />
}
