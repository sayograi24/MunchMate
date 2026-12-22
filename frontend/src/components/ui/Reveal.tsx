import { useEffect, useRef, useState, type ReactNode } from 'react'

// Strong ease-out: starts fast, settles gently. The built-in `ease-out` is too weak.
const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)'

function canObserve() {
  return typeof window !== 'undefined' && 'IntersectionObserver' in window
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

type RevealProps = {
  children: ReactNode
  /** Milliseconds, to stagger neighbours (30-80ms steps feel right). */
  delay?: number
  /** Distance in px the content rises from. Use 0 for a fade-only reveal. */
  distance?: number
  /** Milliseconds. */
  duration?: number
  className?: string
}

export default function Reveal({
  children,
  delay = 0,
  distance = 16,
  duration = 500,
  className = '',
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null)
  // If we can't observe (old browser / no window), show content immediately.
  const [visible, setVisible] = useState(() => !canObserve())
  // Reduced motion = fewer and gentler: keep the fade, drop the movement
  const [reduced] = useState(prefersReducedMotion)

  useEffect(() => {
    if (visible) return

    const element = ref.current
    if (!element) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect() // fire once; never re-animate on scroll-by
        }
      },
      { threshold: 0, rootMargin: '0px 0px -12% 0px' }
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [visible])

  const travel = reduced ? 0 : distance
  const time = reduced ? Math.min(duration, 300) : duration

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible || travel === 0 ? undefined : `translate3d(0, ${travel}px, 0)`,
        // Named properties only, never `transition: all`
        transition: `opacity ${time}ms ${EASE_OUT} ${delay}ms, transform ${time}ms ${EASE_OUT} ${delay}ms`,
      }}
    >
      {children}
    </div>
  )
}