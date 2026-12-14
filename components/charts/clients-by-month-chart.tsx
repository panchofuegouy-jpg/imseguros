"use client"

import { UserPlus } from "lucide-react"
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { ChartBlock } from "@/components/charts/chart-block"

interface ClientsByMonthChartProps {
  /** Clientes dados de alta en los últimos 12 meses. */
  clients: { created_at: string }[]
}

const SHORT_MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]
const LONG_MONTHS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
]

/** Altas de clientes por mes: curva con brillo y relleno en degradé que se apaga hacia abajo. */
export function ClientsByMonthChart({ clients }: ClientsByMonthChartProps) {
  // Los 12 meses siempre presentes, aunque alguno tenga cero altas.
  const now = new Date()
  const months = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 11 + index, 1)
    return {
      key: `${date.getFullYear()}-${date.getMonth()}`,
      label: SHORT_MONTHS[date.getMonth()],
      fullLabel: `${LONG_MONTHS[date.getMonth()]} ${date.getFullYear()}`,
      count: 0,
    }
  })
  const byKey = new Map(months.map((month) => [month.key, month]))
  for (const client of clients) {
    const date = new Date(client.created_at)
    if (Number.isNaN(date.getTime())) continue
    const bucket = byKey.get(`${date.getFullYear()}-${date.getMonth()}`)
    if (bucket) bucket.count++
  }
  const total = months.reduce((sum, month) => sum + month.count, 0)
  const current = months[months.length - 1]
  const peak = months.reduce((best, month) => (month.count > best.count ? month : best), months[0])

  return (
    <ChartBlock
      id="clientes-por-mes"
      title="Clientes nuevos"
      icon={UserPlus}
      figure={String(total)}
      figureLabel={`en 12 meses · ${current.count} este mes · pico en ${peak.label}`}
    >
      <div className="isg-chart__area h-[150px] sm:h-[230px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={months} margin={{ top: 12, right: 14, left: 14, bottom: 0 }}>
            <defs>
              <linearGradient id="clientsFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--pp-accent)" stopOpacity={0.45} />
                <stop offset="60%" stopColor="#2f8f87" stopOpacity={0.12} />
                <stop offset="100%" stopColor="#2f8f87" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="clientsStroke" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="var(--pp-accent-2)" />
                <stop offset="100%" stopColor="var(--pp-hi)" />
              </linearGradient>
              <filter id="clientsGlow" x="-20%" y="-50%" width="140%" height="200%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              interval={0}
              tick={{ fontSize: 11, fill: "var(--pp-muted)", fontFamily: "var(--font-mono)" }}
              dy={6}
            />
            <YAxis hide domain={[0, "dataMax + 6"]} />
            <Tooltip
              cursor={{ stroke: "var(--pp-accent)", strokeOpacity: 0.4, strokeDasharray: "3 3" }}
              labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel ?? ""}
              formatter={(value: number) => [value, "Clientes nuevos"]}
              contentStyle={{
                background: "var(--pp-tooltip)",
                border: "1px solid rgb(127 195 189 / .3)",
                borderRadius: 12,
                fontSize: 13,
                color: "var(--pp-fg)",
                backdropFilter: "blur(8px)",
              }}
              labelStyle={{ color: "var(--pp-muted)", fontFamily: "var(--font-mono)", fontSize: 12 }}
              itemStyle={{ color: "var(--pp-fg)" }}
            />
            <Area
              type="monotone"
              dataKey="count"
              stroke="url(#clientsStroke)"
              strokeWidth={2.5}
              fill="url(#clientsFill)"
              filter="url(#clientsGlow)"
              dot={false}
              activeDot={{ r: 5, fill: "var(--pp-hi)", stroke: "var(--pp-accent)", strokeWidth: 3 }}
              isAnimationActive
              animationDuration={1400}
              animationEasing="ease-out"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </ChartBlock>
  )
}
