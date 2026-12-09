"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { Check, Copy } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

/** Clipboard API y, si el navegador la bloquea (pestaña sin foco, http), el método clásico. */
async function writeClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return
  } catch {
    const area = document.createElement("textarea")
    area.value = text
    area.setAttribute("readonly", "")
    area.style.cssText = "position:fixed;opacity:0;pointer-events:none"
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand("copy")
    area.remove()
    if (!ok) throw new Error("copy failed")
  }
}

/** Copia `value` y devuelve un estado "copiado" que se apaga solo. */
function useCopy(value: string, label: string) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => () => clearTimeout(timer.current), [])
  const copy = async () => {
    try {
      await writeClipboard(value)
      setCopied(true)
      toast.success(`${label} copiado`)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 1600)
    } catch {
      toast.error("No se pudo copiar")
    }
  }
  return { copied, copy }
}

interface CopyTileProps {
  icon: ReactNode
  label: string
  value?: string | null
  /** Texto a mostrar cuando no hay valor; en ese caso no se copia. */
  empty?: string
  className?: string
}

/** Ficha de dato del perfil. Al pasar el mouse aparece el ícono de copiar; un clic copia el valor. */
export function CopyTile({ icon, label, value, empty = "—", className }: CopyTileProps) {
  const has = !!value?.trim()
  const { copied, copy } = useCopy(value ?? "", label)
  const body = (
    <>
      <span className="isg-field__label">
        <span className="isg-field__icon" aria-hidden>{icon}</span>
        {label}
      </span>
      <span className={cn("isg-field__value", !has && "text-muted-foreground")} title={value ?? undefined}>
        {has ? value : empty}
      </span>
      {has && (
        <span className="isg-field__copy" data-copied={copied || undefined} aria-hidden>
          {copied ? <Check /> : <Copy />}
        </span>
      )}
    </>
  )
  if (!has) return <div className={cn("isg-field", className)}>{body}</div>
  return (
    <button
      type="button"
      onClick={copy}
      className={cn("isg-field", className)}
      data-copied={copied || undefined}
      aria-label={`Copiar ${label.toLowerCase()}: ${value}`}
    >
      {body}
    </button>
  )
}

/** Texto (p. ej. el nombre) que se copia con un clic; el ícono aparece al pasar el mouse. */
export function CopyText({ value, label, children, className }: { value: string; label: string; children: ReactNode; className?: string }) {
  const { copied, copy } = useCopy(value, label)
  return (
    <button
      type="button"
      onClick={copy}
      className={cn("isg-copytext group/copy", className)}
      data-copied={copied || undefined}
      aria-label={`Copiar ${label.toLowerCase()}: ${value}`}
    >
      <span className="min-w-0 truncate">{children}</span>
      <span className="isg-copytext__icon" aria-hidden>{copied ? <Check /> : <Copy />}</span>
    </button>
  )
}
