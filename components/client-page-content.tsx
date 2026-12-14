"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { WhatsAppIcon } from "@/components/brand/whatsapp-icon"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { Plus, Search, User, Trash2, RefreshCw, Mail, MailX, ArrowUp, ArrowDown, ArrowUpDown, ArrowRight, Copy, Check, IdCard, X } from "lucide-react"
import { CreateClientDialog } from "@/components/create-client-dialog"
import Link from "next/link"
import { toast } from "sonner"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  PaginationEllipsis,
} from "@/components/ui/pagination"

interface Client {
    id: string
    nombre: string
    email: string
    telefono: string | null
    documento: string
    direccion: string | null
    created_at: string
    numero_cliente: number | null
    departamento: string | null
    policies?: { count: number }[]
}

type ClientSortKey = "numero" | "nombre" | "polizas"

interface ClientPageContentProps {
    initialClients: Client[]
    onClientsUpdate: () => void
}

export function ClientPageContent({ initialClients, onClientsUpdate }: ClientPageContentProps) {
    const [clients, setClients] = useState<Client[]>(initialClients)
    const [searchTerm, setSearchTerm] = useState("")
    const [showCreateDialog, setShowCreateDialog] = useState(false)
    const [currentPage, setCurrentPage] = useState(1)
    const [isSearching, setIsSearching] = useState(false)
    const [copiedValueKey, setCopiedValueKey] = useState<string | null>(null)
    const [isSearchFocused, setIsSearchFocused] = useState(false)
    const [highlightedSuggestion, setHighlightedSuggestion] = useState(-1)
    const itemsPerPage = 50
    const [sort, setSort] = useState<{ key: ClientSortKey; dir: "asc" | "desc" } | null>(null)
    const sentinelRef = useRef<HTMLDivElement | null>(null)

    useEffect(() => {
        setClients(initialClients)
        setCurrentPage(1)
    }, [initialClients])


    // Función de búsqueda mejorada
    const fuzzyMatch = (text: string, search: string): boolean => {
        if (!text) return false;
        
        text = text.toLowerCase();
        search = search.toLowerCase();
        
        // Coincidencia exacta o incluye (más estricto)
        if (text.includes(search)) return true;
        
        // Buscar cada palabra del término de búsqueda
        const searchWords = search.split(/\s+/).filter(w => w.length > 0);
        const textWords = text.split(/\s+/).filter(w => w.length > 0);
        
        // Si todas las palabras de búsqueda están contenidas en alguna palabra del texto
        const allWordsMatch = searchWords.every(searchWord => 
            textWords.some(textWord => textWord.includes(searchWord))
        );
        
        if (allWordsMatch) return true;
        
        // Búsqueda por iniciales solo si son 2-3 letras y sin espacios
        if (search.length >= 2 && search.length <= 3 && !search.includes(' ')) {
            const initials = textWords.map(w => w[0]).join('');
            if (initials === search || initials.startsWith(search)) return true;
        }
        
        return false;
    };

    const filteredClients = clients.filter((client) => {
        const trimmedSearch = searchTerm.trim();
        if (trimmedSearch === "") return true;
        
        const searchLower = trimmedSearch.toLowerCase();
        
        // Si el término es solo números, buscar SOLO por número de cliente (exacto)
        if (/^\d+$/.test(trimmedSearch)) {
            return client.numero_cliente && client.numero_cliente.toString() === trimmedSearch;
        }
        
        // Si contiene letras, buscar en todos los campos de texto con fuzzy matching
        return (
            fuzzyMatch(client.nombre, searchLower) ||
            fuzzyMatch(client.email || '', searchLower) ||
            fuzzyMatch(client.documento, searchLower) ||
            (client.telefono && client.telefono.includes(trimmedSearch)) ||
            fuzzyMatch(client.departamento || '', searchLower) ||
            fuzzyMatch(client.direccion || '', searchLower)
        );
    });

    const normalizedSuggestionSearch = searchTerm.trim().toLowerCase()
    const searchSuggestions = normalizedSuggestionSearch
        ? clients
            .filter((client) =>
                [
                    client.nombre,
                    client.email,
                    client.documento,
                    client.numero_cliente?.toString(),
                ].some((value) => value?.toLowerCase().includes(normalizedSuggestionSearch)),
            )
            .slice(0, 6)
        : []

    const selectSearchSuggestion = (client: Client) => {
        setSearchTerm(client.nombre.toUpperCase())
        setCurrentPage(1)
        setHighlightedSuggestion(-1)
        setIsSearchFocused(false)
    }

    const handleDeleteClient = useCallback(async (client: Client) => {
        try {
            const response = await fetch(`/api/clients/${client.id}`, {
                method: 'DELETE',
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Error al eliminar el cliente');
            }

            onClientsUpdate() // Refrescar la lista de clientes
            toast.success('Cliente eliminado exitosamente');
        } catch (error: any) {
            toast.error(error.message);
        }
    }, [onClientsUpdate]);

    const handleCopyValue = async (value: string, key: string, label: string) => {
        try {
            await navigator.clipboard.writeText(value)
            setCopiedValueKey(key)
            toast.success(`${label} copiado`)
            window.setTimeout(() => setCopiedValueKey(null), 2000)
        } catch {
            toast.error(`No se pudo copiar el ${label.toLowerCase()}`)
        }
    }

    const totalPages = Math.ceil(filteredClients.length / itemsPerPage)
    const pageGroupStart = Math.floor((currentPage - 1) / 5) * 5 + 1
    const pageGroupEnd = Math.min(pageGroupStart + 4, totalPages)
    const visiblePages = Array.from(
        { length: Math.max(0, pageGroupEnd - pageGroupStart + 1) },
        (_, index) => pageGroupStart + index,
    )
    // Orden por columna (clic: asc → desc → original), sobre toda la lista.
    const sortValue = (c: Client, key: ClientSortKey): string | number => {
        if (key === "numero") return c.numero_cliente ?? -1
        if (key === "polizas") return c.policies?.[0]?.count ?? 0
        return (c.nombre || "").trim()
    }
    if (sort) {
        const dir = sort.dir === "asc" ? 1 : -1
        filteredClients.sort((a, b) => {
            const x = sortValue(a, sort.key), y = sortValue(b, sort.key)
            return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "es", { sensitivity: "base" })) * dir
        })
    }
    const toggleSort = (key: ClientSortKey) => {
        setSort((prev) => (prev?.key !== key ? { key, dir: "asc" } : prev.dir === "asc" ? { key, dir: "desc" } : null))
        setCurrentPage(1)
    }
    const SortHead = ({ k, label, className = "" }: { k: ClientSortKey; label: string; className?: string }) => {
        const active = sort?.key === k
        const Icon = !active ? ArrowUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown
        return (
            <TableHead className={`eyebrow !text-muted-foreground ${className}`} aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
                <button type="button" onClick={() => toggleSort(k)} className="isg-sort" data-active={active || undefined}>
                    {label}
                    <Icon className="isg-sort__icon" aria-hidden />
                </button>
            </TableHead>
        )
    }

    // Scroll infinito: se dibujan de a 50 a medida que se baja.
    const hasMore = currentPage < totalPages
    const paginatedClients = filteredClients.slice(0, currentPage * itemsPerPage)

    useEffect(() => {
        const el = sentinelRef.current
        if (!el || !hasMore) return
        const io = new IntersectionObserver(
            (entries) => { if (entries[0]?.isIntersecting) setCurrentPage((p) => Math.min(p + 1, totalPages)) },
            { rootMargin: "600px 0px" },
        )
        io.observe(el)
        return () => io.disconnect()
    }, [hasMore, totalPages, currentPage])

    return (
        <div className="space-y-6">
            <section className="isg-search !overflow-visible">
            <div className="flex w-full items-center gap-3">
                <div className="group relative min-w-0 flex-1">
                    <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground transition-colors duration-200 group-focus-within:text-primary" />
                    <Input
                        placeholder="Filtrar por nombre, cédula, teléfono o número de cliente…"
                        value={searchTerm}
                        aria-label="Buscar clientes"
                        role="combobox"
                        aria-autocomplete="list"
                        aria-expanded={isSearchFocused && searchSuggestions.length > 0}
                        aria-controls="client-search-suggestions"
                        aria-activedescendant={
                            highlightedSuggestion >= 0
                                ? `client-suggestion-${searchSuggestions[highlightedSuggestion]?.id}`
                                : undefined
                        }
                        autoComplete="off"
                        onFocus={() => setIsSearchFocused(true)}
                        onBlur={() => setIsSearchFocused(false)}
                        onChange={(e) => {
                            setSearchTerm(e.target.value.toUpperCase())
                            setCurrentPage(1)
                            setHighlightedSuggestion(-1)
                            setIsSearchFocused(true)
                        }}
                        onKeyDown={(e) => {
                            if (!searchSuggestions.length) return

                            if (e.key === "ArrowDown") {
                                e.preventDefault()
                                setHighlightedSuggestion((current) =>
                                    Math.min(current + 1, searchSuggestions.length - 1),
                                )
                            } else if (e.key === "ArrowUp") {
                                e.preventDefault()
                                setHighlightedSuggestion((current) => Math.max(current - 1, 0))
                            } else if (e.key === "Enter" && highlightedSuggestion >= 0) {
                                e.preventDefault()
                                selectSearchSuggestion(searchSuggestions[highlightedSuggestion])
                            } else if (e.key === "Escape") {
                                setIsSearchFocused(false)
                                setHighlightedSuggestion(-1)
                            }
                        }}
                        className="h-[52px] w-full rounded-[14px] border-border bg-background pl-12 pr-12 text-base shadow-none transition-all duration-200 placeholder:text-base placeholder:text-muted-foreground focus-visible:border-primary/55 focus-visible:ring-4 focus-visible:ring-primary/15 md:text-base"
                    />
                    {searchTerm && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label="Limpiar búsqueda"
                            className="absolute right-2 top-1/2 size-10 -translate-y-1/2 rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            onClick={() => {
                                setSearchTerm("")
                                setCurrentPage(1)
                                setHighlightedSuggestion(-1)
                            }}
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    )}
                    {isSearchFocused && searchSuggestions.length > 0 && (
                        <div
                            id="client-search-suggestions"
                            role="listbox"
                            className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-border/70 bg-popover p-1.5 shadow-xl"
                        >
                            <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Sugerencias
                            </p>
                            {searchSuggestions.map((client, index) => (
                                <button
                                    key={client.id}
                                    id={`client-suggestion-${client.id}`}
                                    type="button"
                                    role="option"
                                    aria-selected={highlightedSuggestion === index}
                                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                                        highlightedSuggestion === index
                                            ? "bg-primary/10 text-primary"
                                            : "hover:bg-muted/70"
                                    }`}
                                    onMouseDown={(e) => {
                                        e.preventDefault()
                                        selectSearchSuggestion(client)
                                    }}
                                    onMouseEnter={() => setHighlightedSuggestion(index)}
                                >
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                                        <User className="h-4 w-4" />
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-sm font-semibold">
                                            {client.nombre}
                                        </span>
                                        <span className="block truncate text-xs text-muted-foreground">
                                            #{client.numero_cliente || "N/A"} · {client.documento}
                                        </span>
                                    </span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
            </section>

            {/* Celular: una tarjeta por cliente, con el nombre como protagonista. */}
            <ul className="space-y-1.5 md:hidden">
                {paginatedClients.map((client) => {
                    const digits = client.telefono?.replace(/\D/g, "") ?? "";
                    const phone = digits ? (digits.startsWith("598") ? digits : digits.startsWith("0") ? "598" + digits.slice(1) : "598" + digits) : "";
                    const count = client.policies?.[0]?.count ?? 0;
                    return (
                        <li
                            key={client.id}
                            className="group/card relative flex items-center gap-2 overflow-hidden rounded-[18px] border border-border/60 bg-gradient-to-br from-card via-card to-accent/40 py-2.5 pl-4 pr-2 shadow-[0_1px_0_rgb(255_255_255/.7)_inset,0_12px_28px_-22px_rgb(20_34_36/.55)] transition-transform duration-200 active:scale-[.985] dark:from-white/[0.05] dark:via-white/[0.03] dark:to-primary/10"
                        >
                            {/* Filo de luz y barra de acento */}
                            <span aria-hidden className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
                            <span aria-hidden className="absolute inset-y-3 left-0 w-[3px] rounded-r-full bg-gradient-to-b from-primary to-primary/30 shadow-[0_0_10px_rgb(47_143_135/.55)]" />
                            <Link href={`/admin/clientes/${client.id}`} className="min-w-0 flex-1 outline-none">
                                <span className="line-clamp-2 text-[16px] font-semibold capitalize leading-[1.2] tracking-[-0.01em] text-foreground">
                                    {client.nombre.toLowerCase()}
                                </span>
                                <span className="mt-1 flex items-center gap-1.5 font-mono text-[11px] leading-none tabular-nums text-muted-foreground">
                                    <span className="rounded-md bg-primary/10 px-1.5 py-[3px] font-semibold text-primary">#{client.numero_cliente || "—"}</span>
                                    <span className="rounded-md bg-muted/70 px-1.5 py-[3px]">{count} {count === 1 ? "PÓL" : "PÓLS"}</span>
                                    {client.documento && <span className="truncate">{client.documento}</span>}
                                </span>
                            </Link>
                            {phone && (
                                <a
                                    href={`https://wa.me/${phone}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={`Abrir WhatsApp de ${client.nombre}`}
                                    className="grid size-10 shrink-0 place-items-center rounded-full border border-[#25d366]/25 bg-[#25d366]/10 text-[#1f9d55] shadow-[0_0_16px_-6px_rgb(37_211_102/.6)] transition-transform active:scale-90"
                                >
                                    <WhatsAppIcon className="size-[18px]" />
                                </a>
                            )}
                            <Link
                                href={`/admin/clientes/${client.id}`}
                                aria-label={`Ver ficha de ${client.nombre}`}
                                className="grid size-10 shrink-0 place-items-center rounded-full border border-border/60 bg-background/70 text-foreground/70 transition-transform active:scale-90"
                            >
                                <ArrowRight className="size-4" />
                            </Link>
                        </li>
                    );
                })}
            </ul>

            <div className="relative hidden overflow-clip rounded-2xl border bg-card shadow-[0_1px_0_rgb(255_255_255/.6)_inset,0_18px_40px_-28px_rgb(20_34_36/.35)] md:block dark:shadow-[0_1px_0_rgb(255_255_255/.04)_inset,0_18px_40px_-24px_rgb(0_0_0/.7)]">
                <span aria-hidden className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
                <Table className="isg-due-table table-fixed [&_td]:py-3 [&_th]:h-11">
                    <TableHeader>
                        <TableRow className="border-b bg-muted/40 hover:bg-muted/40">
                            <SortHead k="numero" label="N° Cliente" className="w-36 pl-5" />
                            <SortHead k="nombre" label="Nombre" />
                            <SortHead k="polizas" label="Pólizas" className="w-28 text-center" />
                            <TableHead className="eyebrow w-24 text-center !text-muted-foreground">Email</TableHead>
                            <TableHead className="eyebrow w-28 text-center !text-muted-foreground">Documento</TableHead>
                            <TableHead className="eyebrow w-28 text-center !text-muted-foreground">WhatsApp</TableHead>
                            <TableHead className="eyebrow w-44 pr-5 text-center !text-muted-foreground">Acciones</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {paginatedClients.map((client) => (
                            <TableRow
                                key={client.id}
                                className="group/row relative border-border/60 transition-colors duration-200 hover:bg-gradient-to-r hover:from-accent/60 hover:via-accent/20 hover:to-transparent"
                            >
                                <TableCell className="relative pl-5">
                                    <span aria-hidden className="absolute inset-y-2 left-0 w-[3px] scale-y-0 rounded-full bg-primary shadow-[0_0_10px_rgb(47_143_135/.6)] transition-transform duration-300 ease-[cubic-bezier(.2,.8,.2,1)] group-hover/row:scale-y-100" />
                                    <span className="font-mono text-[15px] font-semibold tabular-nums text-primary">
                                        #{client.numero_cliente || "—"}
                                    </span>
                                </TableCell>
                                <TableCell>
                                    <Link href={`/admin/clientes/${client.id}`} className="group/name block min-w-0 outline-none">
                                        <span className="block truncate text-[15px] font-semibold text-foreground transition-colors group-hover/name:text-primary group-focus-visible/name:underline">
                                            {client.nombre}
                                        </span>
                                        {client.documento && (
                                            <span className="block truncate font-mono text-xs text-muted-foreground">{client.documento}</span>
                                        )}
                                    </Link>
                                </TableCell>
                                <TableCell className="text-center">
                                    <span className="isg-tabs__count !min-w-8 !h-6 !text-xs" title="Pólizas">{client.policies?.[0]?.count ?? 0}</span>
                                </TableCell>
                                <TableCell className="text-center">
                                    {client.email ? (
                                        <HoverCard openDelay={150} closeDelay={100}>
                                            <HoverCardTrigger asChild>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="icon"
                                                    aria-label={`Ver email de ${client.nombre}`}
                                                    className="size-9 rounded-xl border-border/70 bg-background/60 text-muted-foreground shadow-none transition-all duration-200 hover:-translate-y-px hover:border-primary/40 hover:bg-accent hover:text-primary hover:shadow-[0_6px_16px_-8px_rgb(31_82_87/.5)]"
                                                >
                                                    <Mail className="h-4 w-4" />
                                                </Button>
                                            </HoverCardTrigger>
                                            <HoverCardContent align="start" className="w-auto max-w-sm space-y-3">
                                                <div>
                                                    <p className="text-xs font-medium text-muted-foreground">Email</p>
                                                    <p className="mt-1 break-all text-sm font-semibold">{client.email}</p>
                                                </div>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    className="w-full"
                                                    onClick={() => handleCopyValue(client.email, `email-${client.id}`, "Email")}
                                                >
                                                    {copiedValueKey === `email-${client.id}` ? (
                                                        <>
                                                            <Check className="h-4 w-4 text-primary" />
                                                            Copiado
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Copy className="h-4 w-4" />
                                                            Copiar email
                                                        </>
                                                    )}
                                                </Button>
                                            </HoverCardContent>
                                        </HoverCard>
                                    ) : (
                                        <span
                                            className="inline-flex size-9 items-center justify-center rounded-xl border border-dashed border-border text-muted-foreground/50"
                                            aria-label="Cliente sin email"
                                            title="Sin email"
                                        >
                                            <MailX className="h-4 w-4" />
                                        </span>
                                    )}
                                </TableCell>
                                <TableCell className="text-center">
                                    <HoverCard openDelay={150} closeDelay={100}>
                                        <HoverCardTrigger asChild>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="icon"
                                                aria-label={`Ver documento de ${client.nombre}`}
                                                className="size-9 rounded-xl border-border/70 bg-background/60 text-muted-foreground shadow-none transition-all duration-200 hover:-translate-y-px hover:border-primary/40 hover:bg-accent hover:text-primary hover:shadow-[0_6px_16px_-8px_rgb(31_82_87/.5)]"
                                            >
                                                <IdCard className="h-4 w-4" />
                                            </Button>
                                        </HoverCardTrigger>
                                        <HoverCardContent align="start" className="w-auto min-w-52 space-y-3">
                                            <div>
                                                <p className="text-xs font-medium text-muted-foreground">Documento</p>
                                                <p className="mt-1 text-sm font-semibold">{client.documento}</p>
                                            </div>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                className="w-full"
                                                onClick={() => handleCopyValue(client.documento, `documento-${client.id}`, "Documento")}
                                            >
                                                {copiedValueKey === `documento-${client.id}` ? (
                                                    <>
                                                        <Check className="h-4 w-4 text-primary" />
                                                        Copiado
                                                    </>
                                                ) : (
                                                    <>
                                                        <Copy className="h-4 w-4" />
                                                        Copiar documento
                                                    </>
                                                )}
                                            </Button>
                                        </HoverCardContent>
                                    </HoverCard>
                                </TableCell>
                                <TableCell className="text-center">
                                    {client.telefono ? (
                                        (() => {
                                            const digits = client.telefono.replace(/\D/g, "");
                                            const phone = digits.startsWith("598") ? digits : digits.startsWith("0") ? "598" + digits.slice(1) : "598" + digits;
                                            return phone ? (
                                                <a
                                                    href={`https://wa.me/${phone}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    title="Abrir WhatsApp"
                                                    aria-label={`Abrir WhatsApp de ${client.nombre}`}
                                                    className="isg-act isg-act--wa !size-9"
                                                >
                                                    <WhatsAppIcon className="size-[17px]" />
                                                </a>
                                            ) : null;
                                        })()
                                    ) : (
                                        <span className="inline-flex size-9 items-center justify-center rounded-xl border border-dashed border-border font-mono text-[10px] text-muted-foreground/60" title="Sin teléfono">—</span>
                                    )}
                                </TableCell>
                                <TableCell className="pr-5 text-center">
                                    <div className="flex items-center justify-center gap-1.5">
                                        <Button
                                            asChild
                                            variant="outline"
                                            size="sm"
                                            className="h-9 rounded-xl border-border/70 bg-background/60 px-3.5 transition-all duration-200 hover:border-primary/40 hover:bg-primary hover:text-primary-foreground hover:shadow-[0_8px_20px_-8px_rgb(31_82_87/.7)]"
                                        >
                                            <Link href={`/admin/clientes/${client.id}`}>
                                                Ver ficha
                                                <ArrowRight className="size-3.5 transition-transform group-hover/row:translate-x-0.5" aria-hidden />
                                            </Link>
                                        </Button>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label={`Eliminar a ${client.nombre}`}
                                                    title="Eliminar cliente"
                                                    className="size-9 rounded-xl text-muted-foreground/60 opacity-60 transition-all duration-200 group-hover/row:opacity-100 hover:bg-danger-soft hover:text-destructive focus-visible:opacity-100"
                                                >
                                                    <Trash2 />
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>¿Eliminar a este cliente?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        Esta acción no se puede deshacer. Eliminará permanentemente al cliente "{client.nombre}", 
                                                        todas sus pólizas asociadas, archivos y su cuenta de usuario.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>No, volver</AlertDialogCancel>
                                                    <AlertDialogAction
                                                        onClick={() => handleDeleteClient(client)}
                                                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                                    >
                                                        Sí, eliminar cliente
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            {filteredClients.length > 0 && (
                <div ref={sentinelRef} className="flex items-center justify-center gap-3 border-t border-dashed pt-4 text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                    {hasMore ? (
                        <>
                            <span className="size-1.5 animate-pulse rounded-full bg-primary shadow-[0_0_8px_var(--primary)]" aria-hidden />
                            Cargando más · {paginatedClients.length} de {filteredClients.length}
                        </>
                    ) : (
                        <>Mostrando los {filteredClients.length} clientes</>
                    )}
                </div>
            )}

            {paginatedClients.length === 0 && (
                <Card>
                    <CardContent className="text-center py-8">
                        <User className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <h3 className="text-lg font-semibold mb-2">No se encontraron clientes</h3>
                        <p className="text-muted-foreground mb-4">
                            {searchTerm ? "Intenta con otros términos de búsqueda" : "Comienza agregando tu primer cliente"}
                        </p>
                        {!searchTerm && (
                            <Button onClick={() => setShowCreateDialog(true)}>
                                <Plus />
                                Agregar el primer cliente
                            </Button>
                        )}
                    </CardContent>
                </Card>
            )}

            <CreateClientDialog open={showCreateDialog} onOpenChange={setShowCreateDialog} onClientCreated={onClientsUpdate} />
        </div>
    )
}
