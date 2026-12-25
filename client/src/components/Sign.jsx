import { CATEGORIES } from '../categories'

/** Square pictogram, like the ones on a wayfinding sign. */
export default function Sign({ category, size = 36 }) {
  const { icon: Icon, color } = CATEGORIES[category]
  return (
    <span className="sign" style={{ background: color, width: size, height: size }} aria-hidden="true">
      <Icon size={size * 0.56} strokeWidth={2.2} />
    </span>
  )
}
