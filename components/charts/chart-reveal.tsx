"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"

/**
 * Marca su contenido con data-in cuando entra en pantalla (una sola vez), para
 * que las animaciones de los gráficos arranquen al verse y no al cargar oculto.
 */
export function ChartReveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true)
          io.disconnect()
        }
      },
      { threshold: 0.25 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div ref={ref} className={className} data-in={visible || undefined}>
      {children}
    </div>
  )
}

/** Número que cuenta desde 0 hasta su valor al entrar en pantalla. */
export function CountUp({ value, duration = 1100 }: { value: string; duration?: number }) {
  const target = Number(value.replace(/[^\d]/g, ""))
  const ref = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState(Number.isFinite(target) ? "0" : value)
  useEffect(() => {
    if (!Number.isFinite(target) || !ref.current) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setShown(value)
    let raf = 0
    const io = new IntersectionObserver((entries) => {
      if (!entries[0]?.isIntersecting) return
      io.disconnect()
      const start = performance.now()
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration)
        const eased = 1 - Math.pow(1 - t, 4)
        setShown(t === 1 ? value : Math.round(target * eased).toLocaleString("es-UY"))
        if (t < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    })
    io.observe(ref.current)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [target, value, duration])
  return <span ref={ref}>{shown}</span>
}
