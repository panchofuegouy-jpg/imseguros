import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

interface PageHeaderProps {
  /** @deprecated No se muestra. */
  eyebrow?: string
  title: ReactNode
  /** @deprecated No se muestra. */
  description?: ReactNode
  /** Botones a la derecha. La acción principal va última. */
  actions?: ReactNode
  className?: string
}

/** id del lugar donde las pantallas montan sus propios botones (con un portal), al lado del título. */
export const PAGE_HEADER_ACTIONS_ID = "page-header-actions"

/**
 * Encabezado de cada pantalla: solo el título y las acciones, en una línea.
 * `eyebrow` y `description` se aceptan por compatibilidad pero no se muestran:
 * la barra lateral ya dice dónde estás y el contenido se explica solo.
 */
export function PageHeader({ title, actions, className }: PageHeaderProps) {
  return (
    <header
      data-tour="page-header"
      className={cn("flex min-h-10 flex-wrap items-center justify-between gap-x-4 gap-y-3", className)}
    >
      <h1 className="min-w-0 truncate font-display text-2xl tracking-[-0.035em] text-foreground">{title}</h1>
      <div id={PAGE_HEADER_ACTIONS_ID} className="flex min-w-0 max-w-full shrink-0 flex-wrap items-center gap-2 empty:hidden">
        {actions}
      </div>
    </header>
  )
}
