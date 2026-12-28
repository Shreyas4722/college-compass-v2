import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'

/** Reveals its children when they scroll into view. Static under reduced motion. */
export default function ScrollReveal({ children, once = true, threshold = 0.12, delay = 0, y = 20 }) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(false)
  const reduced = useReducedMotion()

  useEffect(() => {
    if (reduced) {
      setVisible(true)
      return
    }
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true)
            if (once) observer.disconnect()
          }
        })
      },
      { threshold },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [reduced, once, threshold, y])

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y }}
      animate={{
        opacity: visible || reduced ? 1 : 0,
        y: visible || reduced ? 0 : y,
      }}
      transition={{ delay, duration: 0.7, ease: 'easeOut' }}
      className="scroll-reveal"
    >
      {children}
    </motion.div>
  )
}
