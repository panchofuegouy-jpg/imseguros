import type React from "react"
import { Building2 } from "lucide-react"
import { formatNumber } from "@/lib/format"
import { ChartBlock } from "@/components/charts/chart-block"
import { CompanyMark } from "@/components/brand/insurance-tags"

interface CompanyShareChartProps {
  data: { name: string; value: number }[]
}

const VISIBLE = 6

function ChartCompanyMark({ name }: { name: string }) {
  return (
    <span className="grid size-6 shrink-0 place-items-center text-[var(--pp-fg)]/90 [filter:drop-shadow(0_0_6px_rgb(127_195_189/.35))]">
      <CompanyMark name={name} className="size-[22px]" />
    </span>
  )
}

/** Pólizas vigentes por aseguradora: barras con degradé teal y un punto de luz en la punta. */
export function CompanyShareChart({ data }: CompanyShareChartProps) {
  const total = data.reduce((sum, item) => sum + item.value, 0)
  const rows: { name: string; value: number; rest?: boolean }[] =
    data.length > VISIBLE
      ? [
          ...data.slice(0, VISIBLE - 1),
          {
            name: `Otras ${data.length - (VISIBLE - 1)}`,
            value: data.slice(VISIBLE - 1).reduce((sum, item) => sum + item.value, 0),
            rest: true,
          },
        ]
      : data
  const max = Math.max(1, ...rows.map((item) => item.value))

  return (
    <ChartBlock
      id="por-aseguradora"
      title="Pólizas por aseguradora"
      icon={Building2}
      figure={String(data.length)}
      figureLabel={data.length === 1 ? "aseguradora" : "aseguradoras"}
    >
      {rows.length === 0 ? (
        <p className="py-4 text-sm text-[var(--pp-muted)]">Todavía no hay pólizas vigentes.</p>
      ) : (
        <ul className="space-y-2.5 sm:space-y-4">
          {rows.map((item, index) => {
            const percent = total ? Math.round((item.value / total) * 100) : 0
            const width = Math.max(2, (item.value / max) * 100)
            const lead = index === 0 && !item.rest
            return (
              <li key={item.name} style={{ "--i": index } as React.CSSProperties} className="isg-chart__row grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 sm:gap-y-2">
                <span className="flex min-w-0 items-center gap-2.5">
                  {!item.rest && <ChartCompanyMark name={item.name} />}
                  <span className={item.rest ? "truncate text-sm text-[var(--pp-muted)]" : "truncate text-sm font-medium text-[var(--pp-fg)]"}>
                    {item.name}
                  </span>
                </span>
                <span className="font-mono text-sm tabular-nums text-[var(--pp-muted)]">
                  <span className="text-[var(--pp-fg)]">{formatNumber(item.value)}</span>
                  <span className="inline-block w-12 text-right">
                    {percent === 0 && item.value > 0 ? "<1" : percent}%
                  </span>
                </span>
                <div className="col-span-2 h-1.5 rounded-full sm:h-2 bg-[var(--pp-track)]" aria-hidden>
                  <div
                    className="isg-chart__bar relative h-full rounded-full"
                    style={{
                      width: `${width}%`,
                      background: item.rest
                        ? "linear-gradient(90deg, rgb(138 145 142 / .3), rgb(138 145 142 / .7))"
                        : "linear-gradient(90deg, rgb(47 143 135 / .25), var(--pp-accent-2) 55%, var(--pp-accent))",
                      boxShadow: lead ? "0 0 18px rgb(127 195 189 / .45)" : undefined,
                    }}
                  >
                    {!item.rest && (
                      <span
                        className="isg-chart__dot absolute right-0 top-1/2 size-2 -translate-y-1/2 translate-x-1/2 rounded-full bg-[var(--pp-hi)]"
                        style={{ boxShadow: "0 0 10px 2px rgb(127 195 189 / .8)" }}
                      />
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </ChartBlock>
  )
}
