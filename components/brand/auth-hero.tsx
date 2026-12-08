"use client"

import { useEffect, useRef, useState } from "react"
import { motion, useReducedMotion } from "framer-motion"
import { IsgleasLogo } from "@/components/brand/isgleas-logo"

const EASE_OUT = [0.22, 1, 0.36, 1] as const

/** Hora de Paysandú en Geist Mono: un dato vivo, no decorativo. */
function useClock() {
  const [now, setNow] = useState<string | null>(null)
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("es-UY", {
      timeZone: "America/Montevideo",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
    const tick = () => setNow(fmt.format(new Date()))
    tick()
    const id = window.setInterval(tick, 15_000)
    return () => window.clearInterval(id)
  }, [])
  return now
}

/**
 * El ícono Refugio construyéndose sobre su grilla de 24 × 24, como en la
 * parte 02 del manual: aparece la grilla, se dibuja el arco, sube la I y se
 * enciende el LED. Es la firma de la pantalla.
 */
function RefugioBlueprint() {
  const reduce = useReducedMotion()
  const t = (delay: number, duration = 0.6) =>
    reduce ? { duration: 0 } : { delay, duration, ease: EASE_OUT }

  return (
    <svg viewBox="-1 -1 26 26" className="h-auto w-full" aria-hidden>
      <defs>
        <filter id="auth-led-glow" x="-200%" y="-200%" width="500%" height="500%">
          <feGaussianBlur stdDeviation="0.9" />
        </filter>
        <radialGradient id="auth-arc" cx="12" cy="9" r="11" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#DCEDEA" />
          <stop offset=".55" stopColor="#7FC3BD" />
          <stop offset="1" stopColor="#2F8F87" />
        </radialGradient>
      </defs>

      {/* Grilla de 24 módulos */}
      <g stroke="#7FC3BD" strokeWidth="0.03">
        {Array.from({ length: 25 }, (_, i) => (
          <motion.g
            key={i}
            initial={{ opacity: 0 }}
            animate={{ opacity: i % 4 === 0 ? 0.32 : 0.12 }}
            transition={t(0.02 * i, 0.4)}
          >
            <line x1={i} y1="0" x2={i} y2="24" />
            <line x1="0" y1={i} x2="24" y2={i} />
          </motion.g>
        ))}
      </g>

      {/* Cuadrado clave, del módulo 4 al 20 */}
      <motion.rect
        x="4"
        y="4"
        width="16"
        height="16"
        fill="none"
        stroke="#F4B63F"
        strokeOpacity="0.45"
        strokeWidth="0.06"
        strokeDasharray="0.4 0.3"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={t(0.45, 0.4)}
      />

      {/* Arco: misma geometría que el logo (r 8 y r 5,5), dibujado por su eje */}
      <motion.path
        d="M5.25 20V12a6.75 6.75 0 0 1 13.5 0v8"
        fill="none"
        stroke="url(#auth-arc)"
        strokeWidth="2.5"
        initial={{ pathLength: reduce ? 1 : 0 }}
        animate={{ pathLength: 1 }}
        transition={t(0.6, 1.1)}
      />

      {/* La I: sube desde la base */}
      <motion.rect
        x="10.75"
        y="11.25"
        width="2.5"
        height="8.75"
        fill="#FFFFFF"
        style={{ originY: 1, transformBox: "fill-box" }}
        initial={{ scaleY: reduce ? 1 : 0 }}
        animate={{ scaleY: 1 }}
        transition={t(1.2, 0.5)}
      />

      {/* El LED: se enciende y queda respirando */}
      <motion.rect
        x="10.75"
        y="8"
        width="2.5"
        height="2.5"
        fill="#FFC94D"
        filter="url(#auth-led-glow)"
        initial={{ opacity: 0 }}
        animate={reduce ? { opacity: 0.9 } : { opacity: [0, 1, 0.55, 0.95] }}
        transition={
          reduce
            ? { duration: 0 }
            : { delay: 1.6, duration: 2.8, times: [0, 0.12, 0.6, 1], repeat: Infinity, repeatType: "mirror" }
        }
      />
      <motion.rect
        x="10.75"
        y="8"
        width="2.5"
        height="2.5"
        fill="#FFE29A"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={t(1.6, 0.15)}
      />

      {/* Cotas en mono, como la lámina de construcción */}
      <motion.g
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={t(1.9, 0.5)}
        fill="#7FC3BD"
        fontSize="0.62"
        style={{ fontFamily: "var(--font-geist-mono), ui-monospace, monospace" }}
      >
        <text x="4" y="3.2">16 m</text>
        <text x="20.4" y="12.2">r 8</text>
        <text x="13.7" y="9.6">LED</text>
      </motion.g>
    </svg>
  )
}

/** Panel de marca de las pantallas de acceso. */
export function AuthHero() {
  const ref = useRef<HTMLElement>(null)
  const clock = useClock()
  const reduce = useReducedMotion()

  // Luz que sigue al puntero sobre la grilla (solo con mouse o trackpad).
  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    ref.current.style.setProperty("--mx", `${e.clientX - r.left}px`)
    ref.current.style.setProperty("--my", `${e.clientY - r.top}px`)
  }

  return (
    <aside
      ref={ref}
      onPointerMove={onPointerMove}
      className="auth-hero brand-v2-grid relative flex flex-row items-center justify-between overflow-hidden bg-[var(--isg-petroleo-900)] px-5 py-5 text-[var(--isg-ink-dark-2)] sm:px-10 lg:min-h-screen lg:flex-col lg:items-stretch lg:px-14 lg:py-12"
    >
      <div aria-hidden className="auth-hero-spotlight pointer-events-none absolute inset-0 hidden lg:block" />

      <IsgleasLogo tone="oscuro" className="relative w-36 sm:w-44 lg:w-52" />

      <p className="brand-mono relative text-right text-[11px] uppercase leading-relaxed tracking-[0.08em] text-[var(--isg-petroleo-300)] lg:hidden">
        Paysandú
        <br />
        Uruguay
      </p>

      <div className="relative hidden lg:grid lg:gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] xl:items-center xl:gap-4">
        <div className="w-full max-w-[280px] xl:order-2 xl:-mr-6 xl:max-w-[360px] xl:justify-self-end">
          <RefugioBlueprint />
        </div>
        <motion.div
          className="space-y-5"
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.6, ease: EASE_OUT }}
        >
          <p className="brand-mono text-xs font-medium uppercase tracking-[0.08em] text-[var(--isg-petroleo-300)]">
            Panel de gestión
          </p>
          <p className="max-w-[13ch] text-5xl font-bold leading-[1.02] tracking-[-0.045em] text-white">
            Tu cartera, <span className="text-[var(--isg-petroleo-300)]">siempre</span> encendida.
          </p>
          <p className="max-w-sm text-lg leading-relaxed">
            Clientes, pólizas, vencimientos y cobranza en un solo lugar.
          </p>
        </motion.div>
      </div>

      <div className="brand-mono relative hidden items-center justify-between text-xs uppercase tracking-[0.08em] text-[var(--isg-ink-dark-3)] lg:flex">
        <span>Isgleas Seguros · Paysandú, Uruguay</span>
        <span className="tabular-nums" suppressHydrationWarning>
          {clock ? `${clock} UYT` : " "}
        </span>
      </div>
    </aside>
  )
}
