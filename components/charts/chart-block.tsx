import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { ChartReveal, CountUp } from "@/components/charts/chart-reveal"

/** Bloque de gráfico dentro del panel oscuro de la cartera: vidrio, ícono, cifra grande y el gráfico. */
export function ChartBlock({
  id,
  title,
  icon: Icon,
  figure,
  figureLabel,
  children,
}: {
  id: string
  title: string
  icon: LucideIcon
  figure: string
  figureLabel: string
  children: ReactNode
}) {
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-3 rounded-2xl pp-glass border border-[var(--pp-border)] p-4 backdrop-blur-sm sm:gap-5 sm:p-6"
    >
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-1 sm:space-y-2">
          <h3 id={id} className="eyebrow text-[var(--pp-muted)]">
            {title}
          </h3>
          <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="font-display text-[26px] leading-none tabular-nums sm:text-3xl text-[var(--pp-fg)]"><CountUp value={figure} /></span>
            <span className="text-[13px] leading-snug text-[var(--pp-muted)] sm:text-sm">{figureLabel}</span>
          </p>
        </div>
        <span className="grid size-8 shrink-0 sm:size-9 place-items-center rounded-xl border border-[var(--pp-accent)]/25 bg-[var(--pp-accent)]/10 text-[var(--pp-accent)]">
          <Icon className="size-[18px]" aria-hidden />
        </span>
      </header>
      <ChartReveal className="isg-chart flex-1">{children}</ChartReveal>
    </section>
  )
}
