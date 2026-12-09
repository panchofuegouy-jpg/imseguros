import { useId } from "react"
import { cn } from "@/lib/utils"

const ARC = "M5.25 20V12a6.75 6.75 0 0 1 13.5 0v8"

/**
 * Cargador con el ícono Refugio. El ícono queda tenue y una luz recorre el arco de una
 * pata a la otra, ida y vuelta; cada vez que pasa por arriba, el píxel LED late.
 * No dice "cargando": el movimiento continuo lo comunica. Con movimiento reducido, solo late el LED.
 */
export function IsgleasLoader({ size = 96, className }: { size?: number; className?: string }) {
  return (
    <span className={cn("relative inline-grid place-items-center text-primary", className)} style={{ width: size, height: size }}>
      <span aria-hidden className="isg-ld-halo absolute inset-[-35%] rounded-full" />
      <svg viewBox="3 3 18 18" className="relative size-full overflow-visible" aria-hidden>
        <defs>
          <linearGradient id="isg-ld-light" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#2F8F87" />
            <stop offset=".5" stopColor="#DCEDEA" />
            <stop offset="1" stopColor="#7FC3BD" />
          </linearGradient>
          <filter id="isg-ld-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation=".9" />
          </filter>
        </defs>

        {/* El ícono en reposo, tenue */}
        <path d={ARC} fill="none" stroke="currentColor" strokeOpacity=".16" strokeWidth="2.5" />
        <rect className="isg-ld-stem" x="10.75" y="11.25" width="2.5" height="8.75" fill="currentColor" />

        {/* La luz que viaja: un halo difuso y el trazo nítido encima */}
        <path className="isg-ld-run" d={ARC} fill="none" stroke="#7FC3BD" strokeWidth="3.2" strokeLinecap="round" pathLength={100} filter="url(#isg-ld-glow)" opacity=".35" />
        <path className="isg-ld-run" d={ARC} fill="none" stroke="url(#isg-ld-light)" strokeWidth="2.5" strokeLinecap="round" pathLength={100} />

        {/* El LED */}
        <rect className="isg-ld-led-glow" x="10.75" y="8" width="2.5" height="2.5" fill="#F4B63F" filter="url(#isg-ld-glow)" opacity=".55" />
        <rect className="isg-ld-led" x="10.75" y="8" width="2.5" height="2.5" fill="#F4B63F" />
      </svg>
    </span>
  )
}

/** Pantalla de carga centrada. Sin texto visible; el lector de pantalla oye "Cargando". */
export function IsgleasLoadingScreen({ label = "Cargando", className }: { label?: string; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={cn("isg-ld-screen grid min-h-[calc(100dvh-4.5rem-5rem)] place-items-center", className)}>
      <IsgleasLoader />
      <span className="sr-only">{label}</span>
    </div>
  )
}

/**
 * Ícono vivo para la marca en la barra: el LED respira y cada tanto una luz recorre el arco.
 * Al pasar el mouse por su contenedor (`group`), la luz pasa enseguida.
 */
/** tone "claro" para fondos claros: arco y fuste en petróleo, luz que barre en teal. */
export function IsgleasLiveMark({ className, tone = "oscuro" }: { className?: string; tone?: "claro" | "oscuro" }) {
  const light = tone === "claro"
  // ids únicos: el riel de escritorio y la barra del celular montan cada uno su ícono, y
  // si el primero del DOM está oculto (display: none) Chrome no pinta los url(#...) que lo usan.
  const uid = useId().replace(/:/g, "")
  const arcId = `isg-live-arc-${uid}`
  const blurId = `isg-live-blur-${uid}`
  return (
    <span className={cn("isg-live relative inline-block", className)}>
      <span aria-hidden className="isg-live-halo absolute inset-[-45%] rounded-full" />
      <svg viewBox="4 4 16 16" className="relative size-full overflow-visible" aria-hidden>
        <defs>
          <linearGradient id={arcId} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor={light ? "#1F5257" : "#2F8F87"} />
            <stop offset="1" stopColor={light ? "#2F8F87" : "#7FC3BD"} />
          </linearGradient>
          <filter id={blurId} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation=".7" />
          </filter>
        </defs>
        {/* Símbolo base */}
        <path d={ARC} fill="none" stroke={`url(#${arcId})`} strokeWidth="2.5" />
        <rect x="10.75" y="11.25" width="2.5" height="8.75" fill={light ? "#1F5257" : "#FFFFFF"} />
        {/* Luz que barre el arco */}
        <path className="isg-live-run" d={ARC} fill="none" stroke={light ? "#7FC3BD" : "#DCEDEA"} strokeWidth="3" strokeLinecap="round" pathLength={100} filter={`url(#${blurId})`} opacity=".7" />
        <path className="isg-live-run" d={ARC} fill="none" stroke={light ? "#DCEDEA" : "#FFFFFF"} strokeWidth="1.2" strokeLinecap="round" pathLength={100} opacity=".9" />
        {/* LED */}
        <rect className="isg-live-led-glow" x="10.75" y="8" width="2.5" height="2.5" fill="#F4B63F" filter={`url(#${blurId})`} />
        <rect x="10.75" y="8" width="2.5" height="2.5" fill="#F4B63F" />
      </svg>
    </span>
  )
}
