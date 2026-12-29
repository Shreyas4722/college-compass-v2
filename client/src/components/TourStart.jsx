import { Rotate3d } from 'lucide-react'

const LABELS = { loading: 'Loading…', ready: 'Start tour', starting: 'Opening…', again: 'Tap again' }

/**
 * Our start screen, in front of the tour's own one.
 *
 * Another site's page can't be started from ours: the visitor has to press the tour's real
 * Start button. So until then the tour is kept see-through at a fixed 800 by 600, where that
 * button is always in the same spot, and only that spot can be pressed, right on top of our
 * button. The numbers are in styles.css, under "Tour start screen".
 */
export default function TourStart({ stage }) {
  return (
    <div className="tour-start">
      <div className="tour-start-text">
        <h2>Look around campus in 360°</h2>
        <p>Drag to look around, and pick a scene from the list to jump to it. Close the tour’s help box when it opens.</p>
      </div>
      <span className={`btn btn-gold tour-start-btn${stage === 'ready' || stage === 'again' ? '' : ' waiting'}`} role="status">
        <Rotate3d size={22} aria-hidden="true" /> {LABELS[stage]}
      </span>
    </div>
  )
}
