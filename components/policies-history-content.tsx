"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FileText, RefreshCw, Search, StickyNote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CompanyIconBadge, CompanyTag, TypeTag } from "@/components/brand/insurance-tags";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { resolvePolicyFileUrl } from "@/lib/policy-file-url";
import { generateWhatsAppPolicyLink } from "@/lib/whatsapp-share";
import { useRouter } from "next/navigation";
import { summarizePolicyNotes } from "@/lib/policy-summary";
import { Car, Home, Info, ArrowDown, ArrowUp, ArrowUpDown, Check, ListFilter, X } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

type SortKey = "poliza" | "cliente" | "aseguradora" | "tipo" | "vigencia";
import { PolicyDocPreview } from "@/components/policy-doc-preview";
import { WhatsAppIcon } from "@/components/brand/whatsapp-icon";

interface Policy {
  id: string;
  numero_poliza: string;
  client_id: string;
  tipo: string;
  vigencia_inicio: string;
  vigencia_fin: string;
  archivo_urls?: string[];
  notas: string | null;
  created_at: string;
  clients: {
    nombre: string;
    numero_cliente: number | null;
    email?: string;
    telefono?: string | null;
  } | null;
  companies: {
    name: string;
  } | null;
}

interface PoliciesHistoryContentProps {
  initialPolicies: Policy[];
}

const formatPolicyDate = (dateString: string) => {
  const [year, month, day] = dateString.split("T")[0].split("-");
  return year && month && day ? `${day}/${month}/${year}` : dateString;
};

export function PoliciesHistoryContent({ initialPolicies }: PoliciesHistoryContentProps) {
  // Derivado de props, no estado: así router.refresh() (que actualiza las props
  // desde el server component) se refleja sin recargar la página.
  const policies = initialPolicies;
  const [searchTerm, setSearchTerm] = useState("");
  const [docPreview, setDocPreview] = useState<{ urls: string[]; title: string } | null>(null);
  const openDoc = (p: { archivo_urls?: string[]; numero_poliza: string; clients?: { nombre?: string } | null }) =>
    setDocPreview({ urls: (p.archivo_urls ?? []).map((u) => resolvePolicyFileUrl(u)), title: `Póliza ${p.numero_poliza}${p.clients?.nombre ? ` · ${p.clients.nombre}` : ""}` });
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState(1);
  const [companyFilter, setCompanyFilter] = useState<string[]>([]);
  const [typeFilter, setTypeFilter] = useState<string[]>([]);
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" } | null>(null);
  const itemsPerPage = 50;


  const fuzzyMatch = (text: string, search: string): boolean => {
    if (!text) return false;

    const normalizedText = text.toLowerCase();
    const normalizedSearch = search.toLowerCase();
    if (normalizedText.includes(normalizedSearch)) return true;

    const searchWords = normalizedSearch.split(/\s+/).filter(Boolean);
    const textWords = normalizedText.split(/\s+/).filter(Boolean);
    if (searchWords.every((searchWord) => textWords.some((textWord) => textWord.includes(searchWord)))) {
      return true;
    }

    if (normalizedSearch.length >= 2 && normalizedSearch.length <= 3 && !normalizedSearch.includes(" ")) {
      const initials = textWords.map((word) => word[0]).join("");
      return initials === normalizedSearch || initials.startsWith(normalizedSearch);
    }

    return false;
  };

  const companyOf = (p: Policy) => (p.companies?.name || "Sin aseguradora").trim();
  const typeOf = (p: Policy) => (p.tipo || "Sin tipo").trim().toUpperCase();
  const companyOptions = Array.from(new Set(policies.map(companyOf))).sort((a, b) => a.localeCompare(b, "es"));
  const typeOptions = Array.from(new Set(policies.map(typeOf))).sort((a, b) => a.localeCompare(b, "es"));

  const filteredPolicies = policies.filter((policy) => {
    if (companyFilter.length && !companyFilter.includes(companyOf(policy))) return false;
    if (typeFilter.length && !typeFilter.includes(typeOf(policy))) return false;
    const search = searchTerm.trim();
    if (!search) return true;

    return (
      fuzzyMatch(policy.numero_poliza, search) ||
      fuzzyMatch(policy.clients?.nombre || "", search) ||
      Boolean(policy.clients?.numero_cliente?.toString().includes(search)) ||
      fuzzyMatch(policy.tipo, search) ||
      fuzzyMatch(policy.companies?.name || "", search) ||
      fuzzyMatch(policy.clients?.email || "", search) ||
      Boolean(policy.clients?.telefono?.includes(search)) ||
      fuzzyMatch(policy.notas || "", search) ||
      policy.vigencia_inicio.includes(search) ||
      policy.vigencia_fin.includes(search)
    );
  });

  // Orden por columna: un clic ordena ascendente, otro descendente, otro vuelve al original.
  const sortValue = (p: Policy, key: SortKey): string => {
    switch (key) {
      case "poliza": return p.numero_poliza || "";
      case "cliente": return p.clients?.nombre || "";
      case "aseguradora": return p.companies?.name || "";
      case "tipo": return p.tipo || "";
      case "vigencia": return (p.vigencia_fin || "").slice(0, 10);
    }
  };
  if (sort) {
    const dir = sort.dir === "asc" ? 1 : -1;
    filteredPolicies.sort((a, b) =>
      sortValue(a, sort.key).trim().localeCompare(sortValue(b, sort.key).trim(), "es", { numeric: true, sensitivity: "base" }) * dir,
    );
  }
  const toggleSort = (key: SortKey) => {
    setSort((prev) => (prev?.key !== key ? { key, dir: "asc" } : prev.dir === "asc" ? { key, dir: "desc" } : null));
    setCurrentPage(1);
  };
  const SortHead = ({ k, label, className = "" }: { k: SortKey; label: string; className?: string }) => {
    const active = sort?.key === k;
    const Icon = !active ? ArrowUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown;
    return (
      <TableHead className={`eyebrow !text-muted-foreground ${className}`} aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
        <button type="button" onClick={() => toggleSort(k)} className="isg-sort" data-active={active || undefined}>
          {label}
          <Icon className="isg-sort__icon" aria-hidden />
        </button>
      </TableHead>
    );
  };

  // Encabezado con filtro por valores (aseguradora, tipo): selección múltiple.
  const FilterHead = ({ label, options, value, onChange, className = "", render }: {
    label: string; options: string[]; value: string[]; onChange: (v: string[]) => void; className?: string;
    render?: (o: string) => React.ReactNode;
  }) => (
    <TableHead className={`eyebrow !text-muted-foreground ${className}`}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" className="isg-sort" data-active={value.length > 0 || undefined}>
            {label}
            {value.length > 0 ? <span className="isg-sort__count">{value.length}</span> : <ListFilter className="isg-sort__icon" aria-hidden />}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="center" sideOffset={6} className="isg-status-menu max-h-80 min-w-56 overflow-y-auto">
          <div className="flex items-center justify-between pr-1">
            <p className="isg-status-menu__head">Filtrar {label.toLowerCase()}</p>
            {value.length > 0 && (
              <button type="button" onClick={() => { onChange([]); setCurrentPage(1); }} className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground">
                <X className="size-3" /> Limpiar
              </button>
            )}
          </div>
          {options.map((o) => {
            const on = value.includes(o);
            return (
              <DropdownMenuItem
                key={o}
                onSelect={(e) => { e.preventDefault(); onChange(on ? value.filter((x) => x !== o) : [...value, o]); setCurrentPage(1); }}
                className="isg-status-menu__item"
                data-current={on || undefined}
              >
                <span className="flex-1 truncate">{render ? render(o) : o}</span>
                {on && <Check className="isg-status-menu__check" aria-hidden />}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </TableHead>
  );

  const totalPages = Math.ceil(filteredPolicies.length / itemsPerPage);
  const hasMore = currentPage < totalPages;
  // Scroll infinito: al acercarse al final se suman 50 filas más (ya están en memoria,
  // así que solo se dibuja de a poco en vez de todo junto).
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return;
    const io = new IntersectionObserver(
      (entries) => { if (entries[0]?.isIntersecting) setCurrentPage((p) => Math.min(p + 1, totalPages)); },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, totalPages, currentPage]);
  const paginatedPolicies = filteredPolicies.slice(
    0,
    currentPage * itemsPerPage,
  );

  const handleRefresh = () => {
    setRefreshing(true);
    // Refrescar en el mismo árbol: el ícono alcanza a girar y el contenido se
    // reemplaza en su lugar, en vez de recargar toda la página.
    router.refresh();
    setTimeout(() => setRefreshing(false), 600);
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  return (
    <div className="space-y-4">

      <Card className="gap-0 py-3">
        <CardContent className="px-3 sm:px-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar por póliza, cliente, aseguradora o teléfono…"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="h-14 rounded-xl pl-12 text-lg placeholder:text-base sm:text-lg sm:placeholder:text-base"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="gap-4 py-4">
        <CardHeader className="px-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CardTitle className="flex items-baseline gap-2 text-base">
                Cartera
                <span className="font-mono text-sm text-muted-foreground">
                  {filteredPolicies.length}{filteredPolicies.length !== policies.length ? ` / ${policies.length}` : ""}
                </span>
              </CardTitle>
              <Button onClick={handleRefresh} disabled={refreshing} variant="outline" size="icon" className="size-9 rounded-xl" aria-label="Actualizar" title="Actualizar">
                <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              </Button>
            </div>
            {/* Resumen por aseguradora: clic filtra la tabla por esa compañía. */}
            <div className="isg-co-summary">
              {companyOptions.map((name) => {
                const count = policies.filter((p) => companyOf(p) === name).length;
                const on = companyFilter.includes(name);
                return (
                  <button
                    key={name}
                    type="button"
                    className="isg-co-summary__item"
                    data-active={on || undefined}
                    aria-pressed={on}
                    title={on ? `Quitar filtro ${name}` : `Ver solo ${name}`}
                    onClick={() => { setCompanyFilter(on ? companyFilter.filter((x) => x !== name) : [...companyFilter, name]); setCurrentPage(1); }}
                  >
                    <CompanyIconBadge name={name} />
                    <span className="isg-co-summary__text">
                      <span className="isg-co-summary__name">{name}</span>
                      <strong>{count}</strong>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-3 sm:px-4">
          {filteredPolicies.length === 0 ? (
            <div className="py-8 text-center text-sm">
              {policies.length === 0
                ? "NO HAY PÓLIZAS REGISTRADAS EN EL SISTEMA."
                : "NO SE ENCONTRARON PÓLIZAS QUE COINCIDAN CON LA BÚSQUEDA."}
            </div>
          ) : (
            <>
              {/* Mobile View - Cards */}
              <div className="space-y-2 md:hidden">
                {paginatedPolicies.map((policy) => (
                  <div key={policy.id} className="rounded-lg border p-3 space-y-2 text-sm">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <p className="text-xs text-muted-foreground font-semibold">Póliza</p>
                        <p className="font-mono font-medium">{policy.numero_poliza}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground font-semibold">Vence</p>
                        <p className="font-medium">{formatPolicyDate(policy.vigencia_fin)}</p>
                      </div>
                    </div>
                    <div className="pt-1 border-t">
                      <p className="text-xs text-muted-foreground font-semibold mb-1">Cliente</p>
                      <Link
                        href={`/admin/clientes/${policy.client_id}`}
                        className="font-semibold text-primary hover:underline truncate block"
                      >
                        {policy.clients?.nombre || "N/A"}
                      </Link>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <p className="text-muted-foreground font-semibold mb-1">Aseguradora</p>
                        <CompanyTag name={policy.companies?.name} />
                      </div>
                      <div>
                        <p className="text-muted-foreground font-semibold mb-1">Tipo</p>
                        <TypeTag tipo={policy.tipo} />
                      </div>
                    </div>
                    {policy.archivo_urls?.length || policy.clients?.telefono ? (
                      <div className="flex gap-2 mt-2 flex-wrap">
                        {policy.archivo_urls?.length ? (
                          <button
                            type="button"
                            onClick={() => openDoc(policy)}
                            className="inline-flex items-center gap-1 rounded border border-primary/50 bg-primary/15 px-2 py-1 text-xs font-medium text-foreground hover:bg-primary/25"
                          >
                            <FileText className="h-3 w-3" />
                            Ver ({policy.archivo_urls.length})
                          </button>
                        ) : null}
                        {policy.clients?.telefono && (() => {
                          const waLink = generateWhatsAppPolicyLink(
                            policy.clients.telefono,
                            policy.clients.nombre,
                            policy.numero_poliza,
                            policy.tipo,
                            policy.vigencia_fin,
                            policy.archivo_urls?.[0] ? resolvePolicyFileUrl(policy.archivo_urls[0]) : undefined
                          );
                          return waLink ? (
                            <a
                              href={waLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded border border-success-strong/30 bg-success-soft px-2 py-1 text-xs font-medium text-success-strong hover:bg-success-soft/700/25"
                            >
                              <WhatsAppIcon className="h-3.5 w-3.5" />
                              WhatsApp
                            </a>
                          ) : null;
                        })()}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>

              <PolicyDocPreview
                urls={docPreview?.urls ?? []}
                title={docPreview?.title ?? ""}
                open={!!docPreview}
                onOpenChange={(open) => { if (!open) setDocPreview(null); }}
              />
              {/* Desktop View - Table */}
              <div className="relative hidden overflow-clip rounded-2xl border bg-card shadow-[0_1px_0_rgb(255_255_255/.6)_inset,0_18px_40px_-28px_rgb(20_34_36/.35)] md:block dark:shadow-[0_1px_0_rgb(255_255_255/.04)_inset,0_18px_40px_-24px_rgb(0_0_0/.7)]">
                <span aria-hidden className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
                <Table className="isg-due-table table-fixed text-sm [&_td]:py-3 [&_th]:h-11">
                  <TableHeader>
                    <TableRow className="border-b bg-muted/40 hover:bg-muted/40">
                      <SortHead k="poliza" label="Póliza" className="w-[10%] pl-5" />
                      <SortHead k="cliente" label="Cliente" className="w-[22%]" />
                      <FilterHead label="Aseguradora" options={companyOptions} value={companyFilter} onChange={setCompanyFilter} className="w-[12%] text-center" />
                      <FilterHead label="Tipo" options={typeOptions} value={typeFilter} onChange={setTypeFilter} className="w-[15%] text-center" />
                      <SortHead k="vigencia" label="Vigencia" className="w-[22%] text-center" />
                      <TableHead className="eyebrow w-[12%] text-center !text-muted-foreground">Doc</TableHead>
                      <TableHead className="eyebrow w-[7%] pr-5 text-center !text-muted-foreground">Notas</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedPolicies.map((policy) => (
                      <TableRow
                        key={policy.id}
                        className="group/row border-border/60 transition-colors duration-200 hover:bg-gradient-to-r hover:from-accent/60 hover:via-accent/20 hover:to-transparent"
                      >
                        <TableCell className="relative truncate pl-5">
                          <span aria-hidden className="absolute inset-y-2 left-0 w-[3px] scale-y-0 rounded-full bg-primary shadow-[0_0_10px_rgb(47_143_135/.6)] transition-transform duration-300 ease-[cubic-bezier(.2,.8,.2,1)] group-hover/row:scale-y-100" />
                          <span className="font-mono text-[13px] font-semibold tabular-nums text-primary">{policy.numero_poliza}</span>
                        </TableCell>
                        <TableCell className="truncate">
                          <Link
                            href={`/admin/clientes/${policy.client_id}`}
                            className="block truncate font-semibold text-foreground transition-colors hover:text-primary focus-visible:underline outline-none"
                            title={policy.clients?.nombre || "Sin cliente"}
                          >
                            {policy.clients?.nombre || "Sin cliente"}
                          </Link>
                          {(() => {
                            const sum = summarizePolicyNotes(policy.notas);
                            if (!sum) return null;
                            const Icon = sum.kind === "vehiculo" ? Car : sum.kind === "inmueble" ? Home : Info;
                            return (
                              <span className="isg-asset" title={policy.notas ?? undefined}>
                                <Icon className="isg-asset__icon" aria-hidden />
                                <span className="truncate">{sum.text}</span>
                                {sum.extra && <span className="isg-asset__plate">{sum.extra}</span>}
                              </span>
                            );
                          })()}
                        </TableCell>
                        <TableCell className="text-center">
                          <CompanyTag name={policy.companies?.name} />
                        </TableCell>
                        <TableCell className="text-center">
                          <TypeTag tipo={policy.tipo} />
                        </TableCell>
                        <TableCell className="text-center">
                          <span className="inline-flex items-center justify-center gap-1">
                            <span className="inline-flex rounded-md border border-success-strong/30 bg-success-soft px-1.5 py-1 text-xs font-semibold text-success-strong" title="Inicio">
                              {formatPolicyDate(policy.vigencia_inicio)}
                            </span>
                            <span className="inline-flex rounded-md border border-destructive/30 bg-danger-soft px-1.5 py-1 text-xs font-semibold text-danger-strong" title="Vencimiento">
                              {formatPolicyDate(policy.vigencia_fin)}
                            </span>
                          </span>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            {policy.archivo_urls?.length ? (
                              <button
                                type="button"
                                onClick={() => openDoc(policy)}
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-border/70 bg-background/60 px-2 text-xs font-semibold text-primary transition-all duration-200 hover:-translate-y-px hover:border-primary/40 hover:bg-accent hover:shadow-[0_6px_16px_-8px_rgb(31_82_87/.5)]"
                                title={`VER DOCUMENTO${policy.archivo_urls.length > 1 ? ` (+${policy.archivo_urls.length - 1})` : ""}`}
                              >
                                <FileText className="h-3.5 w-3.5" />
                                {policy.archivo_urls.length > 1 ? `+${policy.archivo_urls.length - 1}` : "VER"}
                              </button>
                            ) : (
                              <span className="inline-flex size-8 items-center justify-center rounded-lg border border-dashed border-border text-muted-foreground/50" title="Sin documento">—</span>
                            )}
                            {policy.clients?.telefono && (() => {
                              const waLink = generateWhatsAppPolicyLink(
                                policy.clients.telefono,
                                policy.clients.nombre,
                                policy.numero_poliza,
                                policy.tipo,
                                policy.vigencia_fin,
                                policy.archivo_urls?.[0] ? resolvePolicyFileUrl(policy.archivo_urls[0]) : undefined
                              );
                              return waLink ? (
                                <a
                                  href={waLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex size-8 items-center justify-center rounded-lg border border-border/70 bg-background/60 text-success-strong transition-all duration-200 hover:-translate-y-px hover:border-success-strong/40 hover:bg-success-soft hover:shadow-[0_6px_16px_-8px_rgb(31_107_61/.5)]"
                                  title="Compartir por WhatsApp"
                                >
                                  <WhatsAppIcon className="h-4 w-4 text-[#25d366]" />
                                </a>
                              ) : null;
                            })()}
                          </div>
                        </TableCell>
                        <TableCell className="pr-5 text-center">
                          {policy.notas ? (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span className="inline-flex size-8 cursor-help items-center justify-center rounded-lg border border-border/70 bg-background/60 text-muted-foreground transition-colors hover:text-primary" aria-label="Ver notas">
                                    <StickyNote className="h-3.5 w-3.5" />
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent side="top" className="max-w-xs">
                                  <p className="text-xs">{policy.notas}</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          ) : (
                            <span className="text-xs text-muted-foreground/50">—</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}

          {filteredPolicies.length > 0 && (
            <div ref={sentinelRef} className="mt-4 flex items-center justify-center gap-3 border-t border-dashed pt-4 text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
              {hasMore ? (
                <>
                  <span className="size-1.5 animate-pulse rounded-full bg-primary shadow-[0_0_8px_var(--primary)]" aria-hidden />
                  Cargando más · {paginatedPolicies.length} de {filteredPolicies.length}
                </>
              ) : (
                <>Mostrando las {filteredPolicies.length} pólizas</>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
