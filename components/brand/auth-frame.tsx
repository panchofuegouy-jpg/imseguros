import type { ReactNode } from "react"
import { AuthHero } from "@/components/brand/auth-hero"

/**
 * Marco de las pantallas de acceso (login, recuperar y cambiar contraseña),
 * con la identidad v2.0 del manual de marca: petróleo con grilla de 24 px a la
 * izquierda, formulario sobre hueso a la derecha, Geist y un solo LED.
 */
export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="brand-v2 grid min-h-screen grid-rows-[auto_1fr] bg-background text-foreground lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:grid-rows-none">
      <AuthHero />

      <main className="flex items-start justify-center px-5 py-8 sm:px-8 lg:items-center lg:py-10 [&_[data-slot=card]]:w-full [&_[data-slot=card]]:max-w-md [&_[data-slot=card]]:gap-5 [&_[data-slot=card]]:rounded-2xl [&_[data-slot=card]]:border [&_[data-slot=card]]:border-border [&_[data-slot=card]]:bg-card [&_[data-slot=card]]:p-6 [&_[data-slot=card]]:shadow-[var(--shadow-card)] sm:[&_[data-slot=card]]:p-8 lg:[&_[data-slot=card]]:rounded-none lg:[&_[data-slot=card]]:border-0 lg:[&_[data-slot=card]]:bg-transparent lg:[&_[data-slot=card]]:p-0 lg:[&_[data-slot=card]]:shadow-none [&_[data-slot=card-header]]:gap-2 [&_[data-slot=card-header]]:px-0 [&_[data-slot=card-content]]:px-0 [&_[data-slot=card-title]]:text-[32px] [&_[data-slot=card-title]]:font-bold [&_[data-slot=card-title]]:leading-[1.05] [&_[data-slot=card-title]]:tracking-[-0.04em] sm:[&_[data-slot=card-title]]:text-[40px] [&_[data-slot=card-description]]:text-[15px] [&_[data-slot=card-description]]:text-muted-foreground sm:[&_[data-slot=card-description]]:text-base [&_[data-slot=tabs-list]]:h-11 [&_[data-slot=tabs-list]]:rounded-xl [&_[data-slot=tabs-list]]:bg-muted [&_[data-slot=tabs-list]]:p-1 [&_[data-slot=tabs-trigger]]:rounded-[10px] [&_[data-slot=tabs-trigger]]:font-medium [&_[data-slot=tabs-trigger][data-state=active]]:bg-card [&_[data-slot=tabs-trigger][data-state=active]]:text-foreground [&_[data-slot=tabs-trigger][data-state=active]]:shadow-sm [&_[data-slot=label]]:text-sm [&_[data-slot=label]]:font-medium">
        {children}
      </main>
    </div>
  )
}
