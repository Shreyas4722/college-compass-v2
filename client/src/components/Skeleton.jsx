import { motion, useReducedMotion } from 'motion/react'

/** Animated shimmer block shown while content loads. Still under reduced motion. */
export default function Skeleton({ className = '', style, height = '1em', width = '100%', borderRadius = 6 }) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      className={`skeleton ${className}`}
      style={{
        ...style,
        background: 'var(--skeleton)',
        backgroundSize: '200% 100%',
        borderRadius: `${borderRadius}px`,
        height,
        width,
      }}
      animate={{
        backgroundPosition: reduced ? '0 0' : '200% 0',
      }}
      transition={{
        duration: 1.5,
        repeat: reduced ? 0 : Infinity,
        ease: 'linear',
      }}
    />
  )
}
