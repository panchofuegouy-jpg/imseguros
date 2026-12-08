import type { ReactNode } from "react"
import { IsgleasLogo, IsgleasSymbol } from "@/components/brand/isgleas-logo"

/**
 * Marco de las pantallas de acceso (login, recuperar y cambiar contraseña),
 * con la identidad v2.0 del manual de marca: petróleo con grilla de 24 px a la
 * izquierda, formulario sobre hueso a la derecha, Geist y un solo LED.
 */
export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="brand-v2 grid min-h-screen grid-rows-[auto_1fr] bg-background text-foreground lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:grid-rows-none">
      <aside className="brand-v2-grid relative flex flex-row items-center justify-between overflow-hidden bg-[#102A2C] px-5 py-5 text-[#9FB1AE] sm:px-10 lg:min-h-screen lg:flex-col lg:items-stretch lg:px-14 lg:py-12">
        <IsgleasLogo tone="oscuro" className="w-36 sm:w-44 lg:w-56" />

        <p className="brand-mono text-right text-[11px] uppercase leading-relaxed tracking-[0.08em] text-[#7FC3BD] lg:hidden">
          Paysandú
          <br />
          Uruguay
        </p>

        <div className="relative hidden space-y-6 lg:block">
          <p className="brand-mono inline-flex items-center gap-2.5 text-xs font-medium uppercase tracking-[0.08em] text-[#7FC3BD]">
            <span className="brand-v2-led" aria-hidden />
            Panel de gestión
          </p>
          <p className="max-w-[14ch] text-5xl font-bold leading-[1.02] tracking-[-0.045em] text-white xl:text-6xl">
            Tu cartera, en orden y <span className="text-[#7FC3BD]">siempre</span> a mano.
          </p>
          <p className="max-w-sm text-lg leading-relaxed text-[#9FB1AE]">
            Clientes, pólizas, vencimientos y cobranza en un solo lugar.
          </p>
        </div>

        <p className="brand-mono relative hidden text-xs uppercase tracking-[0.08em] text-[#6E8481] lg:block">
          Isgleas Seguros · Paysandú, Uruguay
        </p>

        {/* El símbolo a sangre, como textura: el arco es la cobertura. */}
        <IsgleasSymbol
          tone="oscuro"
          className="pointer-events-none absolute -right-28 -bottom-24 hidden size-[460px] opacity-[0.07] lg:block [&_rect:first-of-type]:fill-transparent"
        />
        {/* Luz suave detrás del titular */}
        <div
          aria-hidden
          className="pointer-events-none absolute -left-32 top-1/3 hidden size-[420px] rounded-full bg-[#7FC3BD]/10 blur-3xl lg:block"
        />
      </aside>

      <main className="flex items-start justify-center px-5 py-8 sm:px-8 lg:items-center lg:py-10 [&_[data-slot=card]]:w-full [&_[data-slot=card]]:max-w-md [&_[data-slot=card]]:gap-5 [&_[data-slot=card]]:rounded-2xl [&_[data-slot=card]]:border [&_[data-slot=card]]:border-border [&_[data-slot=card]]:bg-card [&_[data-slot=card]]:p-6 [&_[data-slot=card]]:shadow-[var(--shadow-card)] sm:[&_[data-slot=card]]:p-8 lg:[&_[data-slot=card]]:rounded-none lg:[&_[data-slot=card]]:border-0 lg:[&_[data-slot=card]]:bg-transparent lg:[&_[data-slot=card]]:p-0 lg:[&_[data-slot=card]]:shadow-none [&_[data-slot=card-header]]:gap-2 [&_[data-slot=card-header]]:px-0 [&_[data-slot=card-content]]:px-0 [&_[data-slot=card-title]]:text-[32px] [&_[data-slot=card-title]]:font-bold [&_[data-slot=card-title]]:leading-[1.05] [&_[data-slot=card-title]]:tracking-[-0.04em] sm:[&_[data-slot=card-title]]:text-[40px] [&_[data-slot=card-description]]:text-[15px] [&_[data-slot=card-description]]:text-muted-foreground sm:[&_[data-slot=card-description]]:text-base [&_[data-slot=tabs-list]]:h-11 [&_[data-slot=tabs-list]]:rounded-xl [&_[data-slot=tabs-list]]:bg-muted [&_[data-slot=tabs-list]]:p-1 [&_[data-slot=tabs-trigger]]:rounded-[10px] [&_[data-slot=tabs-trigger]]:font-medium [&_[data-slot=tabs-trigger][data-state=active]]:bg-card [&_[data-slot=tabs-trigger][data-state=active]]:text-foreground [&_[data-slot=tabs-trigger][data-state=active]]:shadow-sm [&_[data-slot=label]]:text-sm [&_[data-slot=label]]:font-medium">
        {children}
      </main>
    </div>
  )
}
