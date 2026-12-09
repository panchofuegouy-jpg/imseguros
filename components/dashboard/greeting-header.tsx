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
 * Saludo en una franja de una línea: nombre, fecha y lo pendiente en una etiqueta. Se puede cerrar y queda cerrado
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
    <header data-tour="page-header" className="isg-strip isg-greet -mt-2 !mb-4">
      <span className="isg-hero__dot shrink-0" aria-hidden />
      <p className="min-w-0 flex-1 truncate">
        <span className="font-semibold text-foreground">
          {greeting(now)}
          {name ? `, ${name}` : ""}
        </span>
        <span className="isg-strip__sep mx-3 inline-block align-middle" aria-hidden />
        <span className="text-muted-foreground first-letter:uppercase inline-block">
          {WEEKDAYS[now.getDay()]} {now.getDate()} de {MONTHS[now.getMonth()]}
        </span>
      </p>
      <span className="isg-greet__pending" data-done={pendingCount === 0 || undefined}>
        <span className="isg-greet__pulse" aria-hidden />
        {pending}
      </span>
      <button
        type="button"
        onClick={close}
        aria-label="Cerrar saludo"
        className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors duration-[120ms] hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 outline-none"
      >
        <X className="size-4" aria-hidden />
      </button>
    </header>
  )
}
