"use client"

import { useEffect, useState } from "react"
import { X } from "lucide-react"
import { useShellUser } from "@/components/shell/user-context"
import { firstName, greeting } from "@/lib/format"

const WEEKDAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"]
const MONTHS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
]
const STORAGE_KEY = "inicio:saludo-cerrado"

/**
 * Saludo en una sola línea, todo con el mismo peso. Se puede cerrar y queda cerrado
 * hasta el día siguiente. Se calcula en el navegador: la hora es la de ella.
 */
export function GreetingHeader({ pendingCount }: { pendingCount: number }) {
  const user = useShellUser()
  const [now, setNow] = useState<Date | null>(null)
  const [hidden, setHidden] = useState(true)

  useEffect(() => {
    const date = new Date()
    setNow(date)
    setHidden(localStorage.getItem(STORAGE_KEY) === date.toDateString())
  }, [])

  if (!now || hidden) return null

  const name = firstName(user?.displayName)
  const pending =
    pendingCount === 0 ? "todo al día" : pendingCount === 1 ? "1 cosa para hoy" : `${pendingCount} cosas para hoy`

  const close = () => {
    localStorage.setItem(STORAGE_KEY, now.toDateString())
    setHidden(true)
  }

  return (
    <header data-tour="page-header" className="flex items-center gap-3 text-sm text-muted-foreground">
      <p className="min-w-0 flex-1 truncate">
        {greeting(now)}
        {name ? `, ${name}` : ""}
        <span className="px-2 text-border" aria-hidden>·</span>
        {WEEKDAYS[now.getDay()]} {now.getDate()} de {MONTHS[now.getMonth()]}
        <span className="px-2 text-border" aria-hidden>·</span>
        {pending}
      </p>
      <button
        type="button"
        onClick={close}
        aria-label="Cerrar saludo"
        className="grid size-7 shrink-0 place-items-center rounded-md transition-colors duration-[120ms] hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 outline-none"
      >
        <X className="size-4" aria-hidden />
      </button>
    </header>
  )
}
