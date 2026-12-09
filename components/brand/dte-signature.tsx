"use client"

import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"

/*
 * Firma "Desarrollado por DTE" con el logo v4 de Grupo DTE en blanco: la esfera
 * Señal con sus bandas que fluyen (un módulo cada 3 s) y el isotipo DTE.
 * La esfera es un port de esferaSenal (plataforma-dte/src/lib/marca/dibujoMarca.js,
 * que a su vez viene del manual de marca v4); el isotipo son los paths de ese manual.
 * Proporciones del lockup del manual: esfera Ø = alto de letra, luego 0,197·h y el isotipo.
 * Bajo 48 px la esfera va plana (un solo color), como pide el manual.
 */

const TAU = Math.PI * 2
const ANG = (-30 * Math.PI) / 180 // eje de luz de la marca

function esferaSenal(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, color: string, flow: number) {
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, R, 0, TAU)
  ctx.clip()
  ctx.fillStyle = color
  ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R)
  // 6 bandas que se abren hacia la sombra (cortes 2/8 → 7/8) sobre la grilla de 12 módulos a −30°
  ctx.globalCompositeOperation = "destination-out"
  ctx.translate(cx, cy)
  ctx.rotate(ANG)
  const u = (2 * R) / 12
  const f = ((flow % 1) + 1) % 1
  for (let k = -1; k < 6; k += 1) {
    const v = k + f
    const g = Math.max(0, (v + 2) / 8) * Math.min(1, v + 1)
    if (g > 0 && v + g > 0) {
      const top = Math.max(0, v)
      ctx.fillRect(-2 * R, top * u, 4 * R, (v + g - top) * u)
    }
  }
  ctx.restore()
}

function EsferaDte({ className, color = "#FFFFFF" }: { className?: string; color?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    let size = 0
    let raf = 0
    let last = 0
    let visible = true
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

    const paint = (seconds: number) => {
      if (!size) return
      const dpr = canvas.width / size
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      esferaSenal(ctx, size / 2, size / 2, size / 2, color, seconds / 3)
    }

    const resize = () => {
      const box = canvas.getBoundingClientRect()
      const next = Math.round(Math.min(box.width, box.height))
      if (!next) return
      const dpr = Math.min(3, window.devicePixelRatio || 1)
      size = next
      canvas.width = Math.round(next * dpr)
      canvas.height = Math.round(next * dpr)
      paint(reduced ? 0 : performance.now() / 1000)
    }

    resize()
    const resizer = new ResizeObserver(resize)
    resizer.observe(canvas)
    if (reduced) return () => resizer.disconnect()

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (!visible || document.hidden || now - last < 1000 / 30) return
      last = now
      paint(now / 1000)
    }
    raf = requestAnimationFrame(loop)
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
    })
    io.observe(canvas)

    return () => {
      cancelAnimationFrame(raf)
      resizer.disconnect()
      io.disconnect()
    }
  }, [color])

  return <canvas ref={ref} aria-hidden className={cn("block", className)} />
}

function IsotipoDte({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1002 328" fill="currentColor" aria-hidden className={className}>
      <path d="M302.632 70.1006C288.21 48.8783 268.518 31.7709 245.488 20.4574C219.885 8.14978 192.042 1.18902 163.659 0L0 0V54.553V327.318H163.659C192.014 326.494 219.886 319.759 245.488 307.543C268.812 296.277 288.792 279.118 303.45 257.763C321.156 229.651 329.995 196.862 328.817 163.659C329.624 130.558 320.504 97.9735 302.632 70.1006ZM221.894 259.127C203.617 267.6 183.798 272.242 163.659 272.765H54.5529V54.553H163.659C183.936 55.5157 203.801 60.6213 222.03 69.5551C257.08 87.5576 274.265 118.38 274.265 163.659C274.265 208.938 257.08 240.442 221.894 259.127Z" />
      <path d="M325.953 0V54.553H464.517V327.318H519.343V54.553H653.27V0H325.953Z" />
      <path d="M729.373 272.761V190.932H947.993V136.243H729.373V54.5494H1002V0.132812H674.547V54.5494V327.451H675.229H1002V272.761H729.373Z" />
    </svg>
  )
}

/**
 * Firma para el pie de la barra lateral. `labelClassName` recibe las clases que
 * esconden el texto cuando la barra está cerrada: ahí queda solo la esfera.
 */
export function DteSignature({ labelClassName, tabIndex, color }: { labelClassName?: string; tabIndex?: number; color?: string }) {
  return (
    <a
      href="https://grupodte.com"
      target="_blank"
      rel="noopener noreferrer"
      tabIndex={tabIndex}
      aria-label="Desarrollado por Grupo DTE"
      title="Desarrollado por Grupo DTE"
      className="group flex h-9 w-full items-center gap-2.5 rounded-xl px-[15px] text-white/45 outline-none transition-colors duration-200 hover:text-white/80 focus-visible:ring-2 focus-visible:ring-[#7fc3bd]/70"
    >
      <EsferaDte color={color} className="size-4 shrink-0 opacity-80 transition-opacity duration-200 group-hover:opacity-100" />
      <span className={cn("flex items-center gap-[7px]", labelClassName)}>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em]">Desarrollado por</span>
        <IsotipoDte className="h-[10px] w-auto text-white" />
      </span>
    </a>
  )
}
