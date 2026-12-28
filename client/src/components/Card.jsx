import { motion, useReducedMotion } from 'motion/react'

/** A card that lifts on hover and presses on tap. Still under reduced motion. */
export default function Card({ children, className = '', hover = true }) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      className={`card ${className}`}
      whileHover={!reduced && hover ? { y: -6, scale: 1.02 } : {}}
      whileTap={!reduced && hover ? { scale: 0.97 } : {}}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
    >
      {children}
    </motion.div>
  )
}
