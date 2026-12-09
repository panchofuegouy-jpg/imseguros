import type { CSSProperties, ReactNode } from "react"
import { cn } from "@/lib/utils"

const slug = (name: string) =>
  name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "")

/**
 * Marcas de las aseguradoras redibujadas en vector, a una tinta (currentColor), en una caja de 24.
 * Versiones simplificadas para usar chicas dentro de la app.
 */
const MARKS: Record<string, ReactNode> = {
  // SURA: el abanico de alas
  sura: (
    <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M4 19 L20 5" />
      <path d="M4 19 L20 9.5" />
      <path d="M4 19 L20 14" />
      <path d="M4 19 L18 18.5" />
    </g>
  ),
  // BSE: tres círculos encadenados
  bse: (
    <g fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="5.5" cy="12" r="3.8" />
      <circle cx="12" cy="12" r="3.8" />
      <circle cx="18.5" cy="12" r="3.8" />
    </g>
  ),
  // Porto: la vela con tres franjas
  porto: (
    <g fill="currentColor">
      <path d="M4 5c5 0 11 .8 16 3-4-.2-9 0-14 1.6z" />
      <path d="M4 11c5-1 11-1 16 .8-4.5.2-9.5.9-14 2.6z" />
      <path d="M4 17c5-1.6 11-2.1 16-1.1-4.5.8-9.5 2.2-14 4.1z" />
    </g>
  ),
  // Mapfre: la gota y las dos hojas
  mapfre: (
    <g fill="currentColor">
      <circle cx="12" cy="7.5" r="3.6" />
      <path d="M12 13.5c-2-2.3-6.4-3.3-9.5-1.6 1.4 3 5.6 4.2 9.5 1.6z" />
      <path d="M12 13.5c2-2.3 6.4-3.3 9.5-1.6-1.4 3-5.6 4.2-9.5 1.6z" />
    </g>
  ),
  // Sancor: el círculo con la S
  sancor: (
    <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M16 8.5c-1-1.3-2.5-1.8-4-1.8-2.2 0-3.8 1.2-3.8 2.8 0 3.6 7.8 1.8 7.8 5.3 0 1.7-1.7 2.9-4 2.9-1.6 0-3.1-.6-4-1.9" />
    </g>
  ),
}

/** Color de marca de cada aseguradora (aproximado), para su etiqueta. */
const COMPANY_COLORS: Record<string, string> = {
  sura: "#0b5bd3",
  bse: "#0093d0",
  porto: "#0a6fb8",
  mapfre: "#d0211c",
  sancor: "#a3195b",
}

/** Paleta para tipos y para aseguradoras sin color propio. Tonos medios que se leen en claro y oscuro. */
const PALETTE = ["#2f8f87", "#7c5cc4", "#c2410c", "#b45309", "#be185d", "#0e7490", "#4d7c0f", "#475569"]

function hashColor(text: string) {
  let h = 0
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return PALETTE[h % PALETTE.length]
}

/** Color por familia de cobertura; lo que no encaja toma un color fijo según el texto. */
function typeColor(tipo: string) {
  const t = slug(tipo)
  if (/moto/.test(t)) return "#b45309"
  if (/auto|car|vehic|motor/.test(t)) return "#2f8f87"
  if (/hogar|resid|vivien|casa|incend/.test(t)) return "#7c5cc4"
  if (/vida|salud|accident|personal/.test(t)) return "#be185d"
  if (/transp|carga|valor|maritim/.test(t)) return "#c2410c"
  if (/respons|rc|civil/.test(t)) return "#475569"
  if (/global|integral|empres|comerc|individ/.test(t)) return "#0e7490"
  if (/caucion|garant/.test(t)) return "#4d7c0f"
  return hashColor(t)
}

/** Ícono de la aseguradora, o sus iniciales si no tiene marca dibujada. */
export function CompanyMark({ name, className }: { name: string; className?: string }) {
  const mark = MARKS[slug(name)]
  if (!mark) {
    return (
      <span className={cn("grid place-items-center font-mono text-[9px] font-bold uppercase", className)} aria-hidden>
        {name.slice(0, 2)}
      </span>
    )
  }
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      {mark}
    </svg>
  )
}

const tagBase =
  "isg-tag inline-flex max-w-full items-center gap-1.5 truncate rounded-lg border px-2 py-1 text-xs font-semibold whitespace-nowrap"

/** Etiqueta de aseguradora: su ícono y su nombre, en su color de marca. */
export function CompanyTag({ name, className }: { name?: string | null; className?: string }) {
  if (!name) return <span className="text-xs text-muted-foreground">—</span>
  const color = COMPANY_COLORS[slug(name)] ?? hashColor(slug(name))
  return (
    <span className={cn(tagBase, className)} style={{ "--tag": color } as CSSProperties} title={name}>
      <CompanyMark name={name} className="size-3.5 shrink-0" />
      <span className="truncate">{name}</span>
    </span>
  )
}

/** Etiqueta de tipo de póliza, con un color por familia de cobertura. */
export function TypeTag({ tipo, className }: { tipo?: string | null; className?: string }) {
  if (!tipo) return <span className="text-xs text-muted-foreground">—</span>
  return (
    <span className={cn(tagBase, "uppercase", className)} style={{ "--tag": typeColor(tipo) } as CSSProperties} title={tipo}>
      <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-[var(--tag)] shadow-[0_0_6px_var(--tag)]" />
      <span className="truncate">{tipo}</span>
    </span>
  )
}

/** Logos reales en public/aseguradoras. */
const LOGOS: Record<string, string> = {
  bse: "/aseguradoras/bse.png",
  sura: "/aseguradoras/sura.png",
  mapfre: "/aseguradoras/mapfre.png",
  porto: "/aseguradoras/porto.png",
  sancor: "/aseguradoras/sancor.png",
}

/** Logo de la aseguradora en una placa blanca; sin logo, su ícono o iniciales en su color. */
export function CompanyLogo({ name, className }: { name: string; className?: string }) {
  const key = slug(name)
  const src = LOGOS[key] ?? Object.entries(LOGOS).find(([k]) => key.includes(k))?.[1]
  const color = COMPANY_COLORS[key] ?? hashColor(key)
  return (
    <span className={cn("isg-logo", className)} style={{ "--tag": color } as CSSProperties} aria-hidden>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" />
      ) : (
        <CompanyMark name={name} className="size-3.5" />
      )}
    </span>
  )
}

/** Ícono de la aseguradora (glifo de marca) en un cuadrito teñido con su color. */
export function CompanyIconBadge({ name, className }: { name: string; className?: string }) {
  const color = COMPANY_COLORS[slug(name)] ?? hashColor(slug(name))
  return (
    <span className={cn("isg-co-icon", className)} style={{ "--tag": color } as CSSProperties} aria-hidden>
      <CompanyMark name={name} className="size-[18px]" />
    </span>
  )
}
