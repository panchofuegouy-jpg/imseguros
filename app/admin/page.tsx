import { CompanyTag, TypeTag } from "@/components/brand/insurance-tags"
import { WhatsAppIcon } from "@/components/brand/whatsapp-icon"
import { summarizePolicyNotes } from "@/lib/policy-summary"
import { Car, Home, Info } from "lucide-react"
import Link from "next/link"
import type { LucideIcon } from "lucide-react"
import {
  AlertCircle,
  ArrowRight,
  Cake,
  CalendarClock,
  CheckCircle2,
  Clock,
  HandCoins,
  MessageCircle,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { fetchAllSupabaseRows } from "@/lib/supabase/fetch-all"
import { AdminLayout } from "@/components/admin-layout"
import { RenewalStatusBadge } from "@/components/brand/status-badge"
import { Button } from "@/components/ui/button"
import { CompanyShareChart } from "@/components/charts/policies-by-company-chart"
import { ClientsByMonthChart } from "@/components/charts/clients-by-month-chart"
import { PortfolioPanel, PortfolioStat } from "@/components/dashboard/portfolio-panel"
import { GreetingHeader } from "@/components/dashboard/greeting-header"
import { daysUntil, formatDateLong, formatNumber, relativeDays } from "@/lib/format"
import { generateWhatsAppBirthdayLink, generateWhatsAppRenewalLink } from "@/lib/whatsapp-share"
import { formatDebt } from "@/lib/collections"
import { cn } from "@/lib/utils"

// Siempre con datos del momento: esta pantalla es la lista de tareas del día.
export const dynamic = "force-dynamic"

const toISODate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`

interface ExpiringPolicy {
  id: string
  numero_poliza: string
  tipo: string | null
  vigencia_fin: string
  status: string | null
  notas: string | null
  client_id: string
  clients: { nombre: string; telefono: string | null } | null
  companies: { name: string } | null
}

interface BirthdayClient {
  id: string
  nombre: string
  telefono: string | null
  fecha_nacimiento: string
}

interface DueDebtor {
  id: string
  display_name: string
  next_action_at: string | null
  saldo_por_moneda?: Record<string, number> | null
}

async function getData() {
  const supabase = await createClient()
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const in7 = new Date(today)
  in7.setDate(today.getDate() + 7)
  const in30 = new Date(today)
  in30.setDate(today.getDate() + 30)
  const lastWeek = new Date(today)
  lastWeek.setDate(today.getDate() - 7)
  const yearAgo = new Date(today.getFullYear(), today.getMonth() - 11, 1)

  const [
    totalClients,
    activePolicies,
    expiring30,
    expiringSoon,
    companyRows,
    companies,
    birthdayRows,
    recentClients,
    dueDebtors,
    openClaims,
  ] = await Promise.all([
    supabase.from("clients").select("*", { count: "exact", head: true }),
    supabase.from("policies").select("*", { count: "exact", head: true }).gte("vigencia_fin", toISODate(today)),
    supabase
      .from("policies")
      .select("*", { count: "exact", head: true })
      .gte("vigencia_fin", toISODate(today))
      .lte("vigencia_fin", toISODate(in30)),
    // Vencen en 7 días (o vencieron la semana pasada) y nadie cerró la gestión.
    supabase
      .from("policies")
      .select("id, numero_poliza, tipo, vigencia_fin, status, notas, client_id, clients(nombre, telefono), companies(name)")
      .gte("vigencia_fin", toISODate(lastWeek))
      .lte("vigencia_fin", toISODate(in7))
      .not("status", "in", '("Renovada","No Renovada")')
      .order("vigencia_fin", { ascending: true })
      .limit(8),
    // Todas las pólizas vigentes (solo la aseguradora) para el reparto real de la cartera.
    fetchAllSupabaseRows<{ company_id: string | null }>((from, to) =>
      supabase.from("policies").select("company_id").gte("vigencia_fin", toISODate(today)).range(from, to),
    ),
    supabase.from("companies").select("id, name"),
    fetchAllSupabaseRows<BirthdayClient>((from, to) =>
      supabase
        .from("clients")
        .select("id, nombre, telefono, fecha_nacimiento")
        .not("fecha_nacimiento", "is", null)
        .range(from, to),
    ),
    fetchAllSupabaseRows<{ created_at: string }>((from, to) =>
      supabase.from("clients").select("created_at").gte("created_at", yearAgo.toISOString()).range(from, to),
    ),
    // Cobranza y siniestros son módulos nuevos: si la tabla no existe, la sección se oculta.
    supabase
      .from("collection_debtors")
      .select("id, display_name, next_action_at")
      .lte("next_action_at", new Date().toISOString())
      .not("status", "in", '("al_dia","incobrable")')
      .order("next_action_at", { ascending: true })
      .limit(5),
    supabase
      .from("claims")
      .select("*", { count: "exact", head: true })
      .not("status", "in", '("resolved","closed","archived")'),
  ])

  // Reparto de pólizas vigentes por aseguradora
  const companyNames = new Map((companies.data ?? []).map((company) => [company.id, company.name]))
  const byCompany = new Map<string, number>()
  for (const row of companyRows.data) {
    const name = (row.company_id && companyNames.get(row.company_id)) || "Sin aseguradora"
    byCompany.set(name, (byCompany.get(name) ?? 0) + 1)
  }
  const companyShare = Array.from(byCompany, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)

  // Cumpleaños de hoy y de los próximos 7 días
  const birthdays = birthdayRows.data
    .map((client) => {
      const [, month, day] = client.fecha_nacimiento.split("-").map(Number)
      let next = new Date(today.getFullYear(), month - 1, day)
      if (next < today) next = new Date(today.getFullYear() + 1, month - 1, day)
      const days = Math.round((next.getTime() - today.getTime()) / 86_400_000)
      return { client, days }
    })
    .filter(({ days }) => days <= 7)
    .sort((a, b) => a.days - b.days)

  return {
    totalClients: totalClients.count ?? 0,
    activePolicies: activePolicies.count ?? 0,
    expiring30: expiring30.count ?? 0,
    expiringSoon: (expiringSoon.data as unknown as ExpiringPolicy[]) ?? [],
    companyShare,
    birthdays,
    recentClients: recentClients.data,
    dueDebtors: dueDebtors.error ? null : ((dueDebtors.data as DueDebtor[]) ?? []),
    openClaims: openClaims.error ? null : (openClaims.count ?? 0),
  }
}

/** Plazo de una póliza en palabras, con ícono: el estado nunca va solo con color. */
function Deadline({ days, className }: { days: number | null; className?: string }) {
  if (days === null) return null
  const overdue = days < 0
  const label = overdue
    ? `Vencida hace ${Math.abs(days)} ${Math.abs(days) === 1 ? "día" : "días"}`
    : days === 0
      ? "Vence hoy"
      : `Vence en ${days} ${days === 1 ? "día" : "días"}`
  const Icon = overdue ? AlertCircle : Clock
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums",
        className,
        overdue
          ? "bg-danger-soft text-danger-strong"
          : days <= 3
            ? "bg-warning-soft text-warning-strong"
            : "bg-muted text-muted-foreground",
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {label}
    </span>
  )
}

function WhatsAppButton({ href, label }: { href: string; label: string }) {
  return (
    <Button asChild size="icon" variant="ghost" className="size-9 shrink-0 rounded-xl border border-[#25d366]/30 bg-[#25d366]/10 text-[#25d366] hover:bg-[#25d366]/20 hover:text-[#25d366]">
      <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
        <WhatsAppIcon className="size-[18px]" />
      </a>
    </Button>
  )
}

/** Encabezado de un bloque: eyebrow en mono y un enlace discreto. */
function BlockHead({ id, title, icon: Icon, count, href, linkLabel }: {
  id: string
  title: string
  icon: LucideIcon
  count?: number
  href: string
  linkLabel: string
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b px-5 py-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-primary/15 bg-accent text-primary">
          <Icon className="size-[18px]" aria-hidden />
        </span>
        <h2 id={id} className="truncate text-base font-semibold tracking-[-0.01em]">
          {title}
        </h2>
        {count !== undefined && count > 0 && (
          <span className="rounded-full bg-primary px-2 py-0.5 font-mono text-xs font-medium tabular-nums text-primary-foreground">
            {count}
          </span>
        )}
      </div>
      <Link
        href={href}
        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-medium text-primary hover:underline focus-visible:underline outline-none"
      >
        {linkLabel}
        <ArrowRight className="size-3.5" aria-hidden />
      </Link>
    </div>
  )
}

function Quiet({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-2 px-5 py-5 text-sm text-muted-foreground sm:px-6">
      <CheckCircle2 className="size-4 shrink-0 text-success-strong" aria-hidden />
      {children}
    </p>
  )
}

export default async function AdminDashboard() {
  const data = await getData()
  const birthdaysToday = data.birthdays.filter((item) => item.days === 0)
  const debtors = data.dueDebtors ?? []
  const pendingToday = data.expiringSoon.length + birthdaysToday.length + debtors.length

  return (
    <AdminLayout>
      <div className="space-y-10">
        <GreetingHeader pendingCount={pendingToday} />

        <PortfolioPanel>
          <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
            <PortfolioStat label="Clientes" value={formatNumber(data.totalClients)} href="/admin/clientes" icon={Users} highlight />
            <PortfolioStat label="Pólizas vigentes" value={formatNumber(data.activePolicies)} href="/admin/polizas" icon={ShieldCheck} />
            <PortfolioStat
              label="Vencen en 30 días"
              value={formatNumber(data.expiring30)}
              href="/admin/polizas/por-vencer"
              icon={CalendarClock}
              alert={data.expiring30 > 0}
            />
            {data.openClaims !== null ? (
              <PortfolioStat
                label="Siniestros abiertos"
                value={formatNumber(data.openClaims)}
                href="/admin/siniestros"
                icon={ShieldAlert}
                alert={data.openClaims > 0}
              />
            ) : (
              <PortfolioStat label="Cobranza" value="—" href="/admin/cobranza" icon={HandCoins} />
            )}
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            <CompanyShareChart data={data.companyShare} />
            <ClientsByMonthChart clients={data.recentClients} />
          </div>
        </PortfolioPanel>

        {/* Hoy, en tres cifras. El único LED de la pantalla marca lo más urgente. */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            {
              label: "Vencen esta semana",
              hint: "Pólizas sin gestionar",
              value: data.expiringSoon.length,
              icon: CalendarClock,
              href: "#vencen",
              led: data.expiringSoon.length > 0,
            },
            { label: "Cumpleaños hoy", hint: "Para saludar", value: birthdaysToday.length, icon: Cake, href: "#cumples" },
            ...(data.dueDebtors
              ? [{ label: "Cobros para hoy", hint: "Llamados pendientes", value: debtors.length, icon: HandCoins, href: "#cobros" }]
              : []),
          ].map(({ icon: Icon, ...item }) => (
            <a
              key={item.label}
              href={item.href}
              className={cn(
                "group relative isolate flex items-center gap-4 overflow-hidden rounded-2xl border bg-card p-4 outline-none transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:p-5",
                "shadow-[0_1px_2px_rgb(20_34_36/0.04),0_12px_32px_-16px_rgb(20_34_36/0.18)] hover:shadow-[0_1px_2px_rgb(20_34_36/0.04),0_18px_40px_-16px_rgb(31_82_87/0.3)]",
                item.led ? "border-led/40" : "hover:border-primary/25",
              )}
            >
              {/* Degradé y halo de luz */}
              <span
                aria-hidden
                className={cn(
                  "pointer-events-none absolute -right-10 -top-16 -z-10 size-40 rounded-full blur-3xl transition-opacity duration-300",
                  item.led ? "bg-led/30 opacity-100" : "bg-[#7fc3bd]/25 opacity-70 group-hover:opacity-100",
                )}
              />
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 -z-20 bg-gradient-to-br from-transparent via-transparent to-accent/60"
              />
              <span
                aria-hidden
                className={cn(
                  "pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent to-transparent",
                  item.led ? "via-led" : "via-[#2f8f87]/50",
                )}
              />
              <span
                className={cn(
                  "relative grid size-12 shrink-0 place-items-center rounded-2xl text-white",
                  item.led
                    ? "bg-gradient-to-br from-[#ffc94d] to-[#e09a1c] text-[#2a1d02] shadow-[0_8px_20px_-6px_rgb(244_182_63/0.7)]"
                    : "bg-gradient-to-br from-[#2f8f87] to-[#173f43] shadow-[0_8px_20px_-8px_rgb(31_82_87/0.7)]",
                )}
              >
                <Icon className="size-[22px]" aria-hidden />
                {item.led && (
                  <span className="absolute -right-0.5 -top-0.5 flex size-3">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-led opacity-70 motion-reduce:hidden" />
                    <span className="relative inline-flex size-3 rounded-full border-2 border-card bg-led" />
                  </span>
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-3xl leading-none tabular-nums sm:text-4xl">{item.value}</p>
                <p className="mt-1.5 truncate text-sm font-medium text-foreground">{item.label}</p>
                <p className="truncate text-xs text-muted-foreground">{item.hint}</p>
              </div>
              <ArrowRight
                className="size-4 shrink-0 text-muted-foreground opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100"
                aria-hidden
              />
            </a>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-10 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] xl:gap-6">
          <section aria-labelledby="vencen" className="overflow-hidden rounded-3xl border bg-card shadow-[0_1px_2px_rgb(20_34_36/0.04),0_12px_32px_-12px_rgb(20_34_36/0.12)]">
            <BlockHead
              id="vencen"
              title="Vencen esta semana"
              icon={CalendarClock}
              count={data.expiringSoon.length}
              href="/admin/polizas/por-vencer"
              linkLabel="Ver todas"
            />
            {data.expiringSoon.length === 0 ? (
              <Quiet>No hay pólizas sin gestionar que venzan esta semana.</Quiet>
            ) : (
              <ul className="divide-y">
                {data.expiringSoon.map((policy) => {
                  const days = daysUntil(policy.vigencia_fin)
                  const whatsapp = generateWhatsAppRenewalLink({
                    phone: policy.clients?.telefono,
                    clientName: policy.clients?.nombre ?? "",
                    policyNumber: policy.numero_poliza,
                    policyType: policy.tipo,
                    companyName: policy.companies?.name,
                    daysLeft: days ?? 0,
                    expirationLabel: formatDateLong(policy.vigencia_fin),
                  })
                  const name = policy.clients?.nombre ?? "Cliente sin nombre"
                  return (
                    <li key={policy.id} className="flex items-center gap-3 px-4 py-3.5 transition-colors sm:gap-4 sm:px-6 sm:py-4 duration-[120ms] hover:bg-muted/40 sm:px-6">
                      <Link
                        href={`/admin/clientes/${policy.client_id}`}
                        className="group min-w-0 flex-1 outline-none"
                      >
                        {/* En el celular el plazo va arriba, junto a la fecha, para dejarle todo el ancho al nombre. */}
                        <div className="mb-1.5 flex items-center gap-2 sm:hidden">
                          <Deadline days={days} className="!px-2 !py-0.5 !text-[11px]" />
                          <span className="font-mono text-[10.5px] uppercase tracking-wide text-muted-foreground">{formatDateLong(policy.vigencia_fin)}</span>
                        </div>
                        <p className="line-clamp-2 text-[15px] font-semibold capitalize leading-snug text-foreground group-hover:text-primary group-focus-visible:underline sm:truncate sm:normal-case">
                          <span className="sm:hidden">{name.toLowerCase()}</span>
                          <span className="hidden sm:inline">{name}</span>
                        </p>
                        <div className="isg-meta mt-1.5 flex min-w-0 flex-wrap items-center gap-1.5">
                          <span className="isg-due__chip font-mono">{policy.numero_poliza}</span>
                          {policy.companies?.name && <CompanyTag name={policy.companies.name} />}
                          {policy.tipo && <TypeTag tipo={policy.tipo} />}
                          <span className="max-sm:!hidden whitespace-nowrap font-mono text-[11px] uppercase tracking-wide text-muted-foreground">{formatDateLong(policy.vigencia_fin)}</span>
                        </div>
                        {(() => {
                          const sum = summarizePolicyNotes(policy.notas)
                          if (!sum) return null
                          const Icon = sum.kind === "vehiculo" ? Car : sum.kind === "inmueble" ? Home : Info
                          return (
                            <span className="isg-asset mt-1.5" title={policy.notas ?? undefined}>
                              <Icon className="isg-asset__icon" aria-hidden />
                              <span className="truncate">{sum.text}</span>
                              {sum.extra && <span className="isg-asset__plate">{sum.extra}</span>}
                            </span>
                          )
                        })()}
                      </Link>
                      {policy.status && policy.status !== "Pendiente" && (
                        <RenewalStatusBadge status={policy.status} className="hidden md:inline-flex" />
                      )}
                      <Deadline days={days} className="hidden sm:inline-flex" />
                      {whatsapp ? (
                        <WhatsAppButton href={whatsapp} label={`Escribirle a ${name} por WhatsApp`} />
                      ) : (
                        <span className="size-9 shrink-0" aria-hidden />
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <div className="space-y-6">
            <section aria-labelledby="cumples" className="overflow-hidden rounded-3xl border bg-card shadow-[0_1px_2px_rgb(20_34_36/0.04),0_12px_32px_-12px_rgb(20_34_36/0.12)]">
              <BlockHead id="cumples" title="Cumpleaños" icon={Cake} href="/admin/cumpleanos" linkLabel="Ver todos" />
              {data.birthdays.length === 0 ? (
                <Quiet>Nadie cumple años esta semana.</Quiet>
              ) : (
                <ul className="divide-y">
                  {data.birthdays.slice(0, 5).map(({ client, days }) => {
                    const whatsapp = days === 0 ? generateWhatsAppBirthdayLink(client.telefono, client.nombre) : null
                    return (
                      <li key={client.id} className="flex items-center gap-3 px-5 py-3.5 transition-colors duration-[120ms] hover:bg-muted/40 sm:px-6">
                        <Link href={`/admin/clientes/${client.id}`} className="group min-w-0 flex-1 outline-none">
                          <p className="truncate font-medium group-hover:text-primary group-focus-visible:underline">
                            {client.nombre}
                          </p>
                        </Link>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 font-mono text-sm",
                            days === 0 ? "font-medium text-primary" : "text-muted-foreground",
                          )}
                        >
                          {days === 0 && <Cake className="size-3.5" aria-hidden />}
                          {days === 0 ? "Hoy" : relativeDays(days)}
                        </span>
                        {whatsapp && <WhatsAppButton href={whatsapp} label={`Saludar a ${client.nombre}`} />}
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>

            {data.dueDebtors && (
              <section aria-labelledby="cobros" className="overflow-hidden rounded-3xl border bg-card shadow-[0_1px_2px_rgb(20_34_36/0.04),0_12px_32px_-12px_rgb(20_34_36/0.12)]">
                <BlockHead id="cobros" title="Cobros para hoy" icon={HandCoins} href="/admin/cobranza" linkLabel="Cobranza" />
                {debtors.length === 0 ? (
                  <Quiet>No hay llamados de cobranza pendientes.</Quiet>
                ) : (
                  <ul className="divide-y">
                    {debtors.map((debtor) => (
                      <li key={debtor.id}>
                        <Link
                          href={`/admin/cobranza/${debtor.id}`}
                          className="group flex items-center gap-3 px-5 py-3.5 outline-none transition-colors duration-[120ms] hover:bg-muted/40 sm:px-6"
                        >
                          <span className="min-w-0 flex-1 truncate font-medium group-hover:text-primary group-focus-visible:underline">
                            {debtor.display_name}
                          </span>
                          <span className="font-mono text-sm text-muted-foreground">
                            {debtor.saldo_por_moneda ? formatDebt(debtor.saldo_por_moneda) : "Llamar"}
                          </span>
                          <Phone className="size-4 text-muted-foreground group-hover:text-primary" aria-hidden />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </div>
        </div>

      </div>
    </AdminLayout>
  )
}
