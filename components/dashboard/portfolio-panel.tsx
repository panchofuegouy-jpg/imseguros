import Link from "next/link"
import type { LucideIcon } from "lucide-react"
import { ArrowUpRight } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/**
 * Panel de la cartera: superficie petróleo profundo con la grilla de 24 px del manual
 * y un halo de luz teal. Siempre oscuro, en tema claro y en tema oscuro.
 */
export function PortfolioPanel({ children }: { children: ReactNode }) {
  return (
    <section
      aria-labelledby="cartera"
      className="pp-scope relative isolate overflow-clip rounded-3xl border border-[var(--pp-border)] bg-[var(--pp-bg)] p-3.5 text-[var(--pp-fg)] shadow-[var(--pp-shadow)] sm:p-7"
    >
      {/* Grilla de 24 px que se desvanece hacia abajo */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(ellipse_80%_70%_at_30%_0%,black,transparent)]"
        style={{
          backgroundImage:
            "linear-gradient(var(--pp-grid) 1px, transparent 1px), linear-gradient(90deg, var(--pp-grid) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />
      {/* Halos de luz */}
      <div aria-hidden className="pointer-events-none absolute -top-40 left-[10%] -z-10 size-[28rem] rounded-full bg-[#2f8f87]/35 blur-[110px]" />
      <div aria-hidden className="pointer-events-none absolute -right-32 bottom-[-12rem] -z-10 size-[26rem] rounded-full bg-[#7fc3bd]/30 blur-[100px] dark:bg-[#1f5257]/60" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-px bg-gradient-to-r from-transparent via-[var(--pp-accent)]/60 to-transparent" />

      <div className="mb-3 flex items-center gap-2.5 px-1 sm:mb-5 sm:px-0">
        <span className="relative flex size-2">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--pp-accent)] opacity-60 motion-reduce:hidden" />
          <span className="relative inline-flex size-2 rounded-full bg-[var(--pp-accent)]" />
        </span>
        <h2 id="cartera" className="eyebrow text-[var(--pp-muted)]">
          La cartera · en vivo
        </h2>
      </div>
      <div className="space-y-3 sm:space-y-4">{children}</div>
    </section>
  )
}

/** Cifra de la cartera: ícono grande con brillo, número grande y enlace. `highlight` la enciende. */
export function PortfolioStat({
  label,
  value,
  href,
  icon: Icon,
  alert,
  highlight,
}: {
  label: string
  value: string
  href: string
  icon: LucideIcon
  alert?: boolean
  highlight?: boolean
}) {
  const tint = alert ? "var(--pp-warn)" : "var(--pp-accent)"
  return (
    <Link
      href={href}
      className={cn(
        "group relative isolate flex flex-col gap-3 overflow-clip rounded-2xl border p-3.5 outline-none sm:gap-5 sm:p-4 backdrop-blur-sm transition-[background-color,border-color,transform] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] hover:-translate-y-0.5 focus-visible:border-[var(--pp-accent)] sm:p-5",
        highlight
          ? "border-[var(--pp-accent)]/35 bg-gradient-to-br from-[var(--pp-accent)]/[0.16] via-[var(--pp-glass)] to-transparent shadow-[0_0_0_1px_rgb(127_195_189/.08),0_20px_50px_-20px_rgb(47_143_135/.7)]"
          : "pp-glass border-[var(--pp-border)] hover:border-[var(--pp-accent)]/30 hover:brightness-[1.03]",
      )}
    >
      {/* Halo que sigue al ícono; en la destacada queda siempre encendido */}
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute -left-10 -top-10 -z-10 size-40 rounded-full blur-3xl transition-opacity duration-500",
          highlight ? "opacity-100" : "opacity-0 group-hover:opacity-70",
        )}
        style={{ background: alert ? "rgb(240 198 119 / .22)" : "rgb(127 195 189 / .3)" }}
      />
      {highlight && (
        <>
          <span aria-hidden className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-[var(--pp-hi)] to-transparent" />
          <span aria-hidden className="pointer-events-none absolute -bottom-16 right-0 -z-10 h-32 w-48 rounded-full bg-[#2f8f87]/40 blur-3xl" />
        </>
      )}

      <div className="flex items-start justify-between">
        <Icon
          className="size-6 transition-transform sm:size-8 duration-300 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-110"
          strokeWidth={1.5}
          style={{ color: tint, filter: `drop-shadow(0 0 ${highlight ? 10 : 6}px ${alert ? "rgb(240 198 119 / .55)" : "rgb(127 195 189 / .6)"})` }}
          aria-hidden
        />
        <ArrowUpRight
          className="size-4 text-[var(--pp-muted)] opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
          aria-hidden
        />
      </div>
      <div>
        <p
          className={cn(
            "font-display tabular-nums",
            highlight
              ? "bg-gradient-to-b from-[var(--pp-fg)] via-[var(--pp-hi)] to-[var(--pp-accent)] bg-clip-text text-[34px] leading-none text-transparent sm:text-5xl"
              : "text-[30px] leading-none text-[var(--pp-fg)] sm:text-4xl",
          )}
          style={highlight ? { filter: "drop-shadow(0 0 18px rgb(127 195 189 / .45))" } : undefined}
        >
          {value}
        </p>
        <p className={cn("mt-1.5 text-[13px] leading-tight sm:text-sm", highlight ? "font-medium text-[var(--pp-hi)]" : "text-[var(--pp-muted)]")}>
          {label}
          {alert && <span className="sr-only"> (requiere atención)</span>}
        </p>
      </div>
    </Link>
  )
}
