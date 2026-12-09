"use client"

import { useEffect, useState } from "react"
import { Download, ExternalLink, FileText, Loader2 } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

const IMAGE_RE = /\.(png|jpe?g|webp|gif|avif)(\?|$)/i

function fileName(url: string) {
  try {
    return decodeURIComponent(new URL(url).pathname.split("/").pop() || "documento")
  } catch {
    return url.split("/").pop() || "documento"
  }
}

interface PolicyDocPreviewProps {
  /** URLs ya resueltas (resolvePolicyFileUrl). */
  urls: string[]
  /** Número de póliza, para el título. */
  title: string
  open: boolean
  onOpenChange: (open: boolean) => void
  initialIndex?: number
}

/** Vista previa de los adjuntos de una póliza sin salir de la página. */
export function PolicyDocPreview({ urls, title, open, onOpenChange, initialIndex = 0 }: PolicyDocPreviewProps) {
  const [index, setIndex] = useState(initialIndex)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (open) setIndex(initialIndex)
  }, [open, initialIndex])
  useEffect(() => setLoading(true), [index, open])

  const url = urls[index]
  if (!url) return null
  const isImage = IMAGE_RE.test(url)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton
        className="isg-docview flex h-[min(88vh,960px)] w-full max-w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-5xl"
      >
        <header className="isg-docview__head">
          <div className="flex min-w-0 items-center gap-3">
            <span className="isg-docview__badge" aria-hidden><FileText /></span>
            <div className="min-w-0">
              <DialogTitle className="truncate text-base font-bold">Póliza {title}</DialogTitle>
              <DialogDescription className="truncate text-xs" title={fileName(url)}>
                {fileName(url)}
              </DialogDescription>
            </div>
          </div>
          <div className="mr-9 flex shrink-0 items-center gap-1.5">
            <a href={url} target="_blank" rel="noopener noreferrer" className="isg-docview__btn" title="Abrir en otra pestaña">
              <ExternalLink /><span className="hidden sm:inline">Abrir</span>
            </a>
            <a href={url} download className="isg-docview__btn" title="Descargar">
              <Download /><span className="hidden sm:inline">Descargar</span>
            </a>
          </div>
        </header>

        {urls.length > 1 && (
          <nav className="isg-docview__tabs" aria-label="Documentos de la póliza">
            {urls.map((u, i) => (
              <button
                key={u}
                type="button"
                onClick={() => setIndex(i)}
                aria-current={i === index || undefined}
                className={cn("isg-docview__tab")}
              >
                Documento {i + 1}
              </button>
            ))}
          </nav>
        )}

        <div className="isg-docview__stage">
          {loading && (
            <div className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">
              <span className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" />Cargando documento…</span>
            </div>
          )}
          {isImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={url}
              src={url}
              alt={`Documento de la póliza ${title}`}
              onLoad={() => setLoading(false)}
              onError={() => setLoading(false)}
              className="relative mx-auto max-h-full max-w-full object-contain"
            />
          ) : (
            <iframe
              key={url}
              src={`${url}#view=FitH&navpanes=0`}
              title={`Documento de la póliza ${title}`}
              onLoad={() => setLoading(false)}
              className="relative h-full w-full border-0 bg-white"
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
