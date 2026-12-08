import { cn } from "@/lib/utils"

/**
 * Logo Isgleas Seguros · manual de marca v2.0 ("Refugio").
 * La I bajo un arco, en la grilla 24 × 24 (cuadrado clave del módulo 4 al 20),
 * con el píxel amarillo como único LED. El logotipo siempre lleva "SEGUROS" debajo.
 */

type Tone = "claro" | "oscuro"

const TONES: Record<Tone, { arco: string; fuste: string; nombre: string; seguros: string }> = {
  // Sobre fondos claros (hueso, papel)
  claro: { arco: "#2F6F73", fuste: "#1F5257", nombre: "#142224", seguros: "#1F5257" },
  // Sobre petróleo oscuro
  oscuro: { arco: "#7FC3BD", fuste: "#FFFFFF", nombre: "#FFFFFF", seguros: "#7FC3BD" },
}

/** Solo el símbolo, sin contenedor. */
export function IsgleasSymbol({ tone = "oscuro", className }: { tone?: Tone; className?: string }) {
  const c = TONES[tone]
  return (
    <svg viewBox="4 4 16 16" className={className} aria-hidden>
      <path d="M4 20V12a8 8 0 0 1 16 0v8h-2.5v-8a5.5 5.5 0 0 0-11 0v8z" fill={c.arco} />
      <rect x="10.75" y="8" width="2.5" height="2.5" fill="#F4B63F" />
      <rect x="10.75" y="11.25" width="2.5" height="8.75" fill={c.fuste} />
    </svg>
  )
}

/** Logo horizontal: símbolo + "Isgleas" en Geist 700 + "SEGUROS" en Geist Mono. */
export function IsgleasLogo({
  tone = "oscuro",
  className,
  hideSymbol = false,
}: {
  tone?: Tone
  className?: string
  /** Solo el texto: el símbolo lo pone otro componente en el mismo lugar. */
  hideSymbol?: boolean
}) {
  const c = TONES[tone]
  return (
    <svg viewBox="0 0 320 100" role="img" aria-label="Isgleas Seguros" className={cn("h-auto", className)}>
      <svg x="0" y="10" width="80" height="80" viewBox="4 4 16 16" opacity={hideSymbol ? 0 : 1}>
        <path d="M4 20V12a8 8 0 0 1 16 0v8h-2.5v-8a5.5 5.5 0 0 0-11 0v8z" fill={c.arco} />
        <rect x="10.75" y="8" width="2.5" height="2.5" fill="#F4B63F" />
        <rect x="10.75" y="11.25" width="2.5" height="8.75" fill={c.fuste} />
      </svg>
      <text
        x="94"
        y="60"
        fontWeight={700}
        fontSize={62}
        fill={c.nombre}
        letterSpacing={-2.4}
        style={{ fontFamily: "var(--font-geist), system-ui, sans-serif" }}
      >
        Isgleas
      </text>
      <text
        x="97"
        y="86"
        fontWeight={500}
        fontSize={15}
        fill={c.seguros}
        textLength={200}
        lengthAdjust="spacing"
        style={{ fontFamily: "var(--font-geist-mono), ui-monospace, monospace" }}
      >
        SEGUROS
      </text>
    </svg>
  )
}
