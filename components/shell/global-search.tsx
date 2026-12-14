"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronRight, FileText, Search } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"

interface ClientHit {
  id: string
  nombre: string
  documento: string | null
  telefono: string | null
}

interface PolicyHit {
  id: string
  numero_poliza: string
  client_id: string
  clients: { nombre: string } | null
  companies: { name: string } | null
}

/**
 * Buscador de toda la app: clientes por nombre, cédula o teléfono y pólizas por
 * número. Se abre con el botón de la barra superior o con Ctrl/⌘ + K.
 */
export function GlobalSearch() {
  const [open, setOpen] = useState(false)
  const [term, setTerm] = useState("")
  const [clients, setClients] = useState<ClientHit[]>([])
  const [policies, setPolicies] = useState<PolicyHit[]>([])
  const [loading, setLoading] = useState(false)
  const requestId = useRef(0)
  const router = useRouter()

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        setOpen((value) => !value)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  useEffect(() => {
    const query = term.trim()
    if (query.length < 2) {
      setClients([])
      setPolicies([])
      setLoading(false)
      return
    }

    const current = ++requestId.current
    setLoading(true)
    const timeout = setTimeout(async () => {
      const supabase = createClient()
      // Las comas y paréntesis rompen la sintaxis de .or() de PostgREST.
      const safe = query.replace(/[,()]/g, " ")
      const [clientsResult, policiesResult] = await Promise.all([
        supabase
          .from("clients")
          .select("id, nombre, documento, telefono")
          .or(`nombre.ilike.%${safe}%,documento.ilike.%${safe}%,telefono.ilike.%${safe}%`)
          .order("nombre")
          .limit(8),
        supabase
          .from("policies")
          .select("id, numero_poliza, client_id, clients(nombre), companies(name)")
          .ilike("numero_poliza", `%${safe}%`)
          .limit(5),
      ])
      if (current !== requestId.current) return
      setClients((clientsResult.data as ClientHit[]) ?? [])
      setPolicies((policiesResult.data as unknown as PolicyHit[]) ?? [])
      setLoading(false)
    }, 220)

    return () => clearTimeout(timeout)
  }, [term])

  const go = (href: string) => {
    setOpen(false)
    setTerm("")
    router.push(href)
  }

  const hasQuery = term.trim().length >= 2

  return (
    <>
      <button
        type="button"
        data-tour="search"
        onClick={() => setOpen(true)}
        className="group relative flex h-10 w-full max-w-md items-center gap-3 rounded-xl border border-border/80 bg-background/60 px-3.5 text-left text-sm text-muted-foreground outline-none transition-[height,border-color,box-shadow,background-color] duration-[420ms] ease-[cubic-bezier(.2,.8,.2,1)] hover:border-primary/40 hover:bg-background/80 hover:shadow-[0_0_0_4px_rgb(47_143_135/.08),0_0_24px_-6px_rgb(127_195_189/.45)] focus-visible:ring-[3px] focus-visible:ring-ring/50 group-data-[compact=true]/top:h-7 group-data-[compact=true]/top:rounded-lg dark:border-white/10 dark:bg-white/[0.04]"
      >
        <Search className="size-4 shrink-0 transition-colors group-hover:text-primary" aria-hidden />
        <span className="flex-1 truncate">Buscar cliente o póliza…</span>
        <kbd className="hidden rounded-md border border-border/80 bg-background/70 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground transition-opacity group-data-[compact=true]/top:opacity-0 md:inline dark:border-white/10 dark:bg-white/5">
          Ctrl K
        </kbd>
      </button>

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Buscar"
        description="Buscá un cliente por nombre, cédula o teléfono, o una póliza por su número."
        className="top-3 flex max-h-[calc(100dvh-1.5rem)] max-w-[calc(100%-1.5rem)] translate-y-0 flex-col gap-0 rounded-3xl border-border/60 shadow-[0_30px_80px_-20px_rgb(20_34_36/.45)] sm:top-[12%] sm:max-h-[min(640px,80dvh)] sm:max-w-xl [&>[data-slot=command]]:flex [&>[data-slot=command]]:min-h-0 [&>[data-slot=command]]:flex-1 [&>[data-slot=command]]:flex-col"
        showCloseButton={false}
        shouldFilter={false}
      >
        <CommandInput
          value={term}
          onValueChange={setTerm}
          placeholder="Buscar cliente o póliza"
          className="h-16 text-xl"
        />
        <CommandList className="max-h-none min-h-0 flex-1 overscroll-contain px-1 pb-2 [-webkit-overflow-scrolling:touch]">
          {!hasQuery && (
            <p className="px-4 py-8 text-center text-base text-muted-foreground">
              Escribí al menos dos letras para empezar.
            </p>
          )}
          {hasQuery && !loading && (
            <CommandEmpty>
              <span className="text-base">No encontré nada con «{term.trim()}».</span>
            </CommandEmpty>
          )}
          {hasQuery && loading && clients.length === 0 && policies.length === 0 && (
            <p className="px-4 py-8 text-center text-base text-muted-foreground">Buscando…</p>
          )}
          {clients.length > 0 && (
            <CommandGroup heading={`Clientes · ${clients.length}`}>
              {clients.map((client) => (
                <CommandItem
                  key={client.id}
                  value={`cliente-${client.id}`}
                  onSelect={() => go(`/admin/clientes/${client.id}`)}
                  className="group/item gap-3 rounded-2xl px-3 py-3.5 data-[selected=true]:bg-primary/[0.07]"
                >
                  <span className="min-w-0 flex-1 truncate text-lg font-semibold capitalize">{client.nombre.toLowerCase()}</span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground/40 transition-transform group-data-[selected=true]/item:translate-x-0.5 group-data-[selected=true]/item:text-primary" aria-hidden />
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {policies.length > 0 && (
            <CommandGroup heading={`Pólizas · ${policies.length}`}>
              {policies.map((policy) => (
                <CommandItem
                  key={policy.id}
                  value={`poliza-${policy.id}`}
                  onSelect={() => go(`/admin/clientes/${policy.client_id}`)}
                  className="group/item gap-3 rounded-2xl px-3 py-3.5 data-[selected=true]:bg-primary/[0.07]"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-lg font-semibold">Póliza {policy.numero_poliza}</span>
                    <span className="block truncate text-[13px] text-muted-foreground">
                      {[policy.clients?.nombre, policy.companies?.name].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground/40 transition-transform group-data-[selected=true]/item:translate-x-0.5 group-data-[selected=true]/item:text-primary" aria-hidden />
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </CommandDialog>
    </>
  )
}
