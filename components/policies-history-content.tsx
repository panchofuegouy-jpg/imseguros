"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ChevronLeft, ChevronRight, FileText, RefreshCw, Search, MessageCircle, StickyNote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CompanyTag, TypeTag } from "@/components/brand/insurance-tags";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { resolvePolicyFileUrl } from "@/lib/policy-file-url";
import { generateWhatsAppPolicyLink } from "@/lib/whatsapp-share";
import { useRouter } from "next/navigation";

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
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState(1);
  const [topbarActionsContainer, setTopbarActionsContainer] = useState<HTMLElement | null>(null);
  const itemsPerPage = 50;

  useEffect(() => {
    setTopbarActionsContainer(document.getElementById("page-header-actions") ?? document.getElementById("admin-topbar-actions"));
  }, []);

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

  const filteredPolicies = policies.filter((policy) => {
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

  const totalPages = Math.ceil(filteredPolicies.length / itemsPerPage);
  const paginatedPolicies = filteredPolicies.slice(
    (currentPage - 1) * itemsPerPage,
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
      {topbarActionsContainer &&
        createPortal(
          <div className="flex h-14 w-full items-center justify-end">
            <Button
              onClick={handleRefresh}
              disabled={refreshing}
              variant="outline"
              size="sm"
              className="font-semibold"
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              Actualizar
            </Button>
          </div>,
          topbarActionsContainer,
        )}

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
          <CardTitle className="text-sm font-bold">
            Pólizas ({filteredPolicies.length}
            {filteredPolicies.length !== policies.length ? ` de ${policies.length}` : ""})
          </CardTitle>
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
                          <a
                            href={resolvePolicyFileUrl(policy.archivo_urls[0])}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded border border-primary/50 bg-primary/15 px-2 py-1 text-xs font-medium text-foreground hover:bg-primary/25"
                          >
                            <FileText className="h-3 w-3" />
                            Ver ({policy.archivo_urls.length})
                          </a>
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
                              <MessageCircle className="h-3 w-3" />
                              WhatsApp
                            </a>
                          ) : null;
                        })()}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>

              {/* Desktop View - Table */}
              <div className="relative hidden overflow-clip rounded-2xl border bg-card shadow-[0_1px_0_rgb(255_255_255/.6)_inset,0_18px_40px_-28px_rgb(20_34_36/.35)] md:block dark:shadow-[0_1px_0_rgb(255_255_255/.04)_inset,0_18px_40px_-24px_rgb(0_0_0/.7)]">
                <span aria-hidden className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
                <Table className="table-fixed text-sm [&_td]:py-3 [&_th]:h-11">
                  <TableHeader>
                    <TableRow className="border-b bg-muted/40 hover:bg-muted/40">
                      <TableHead className="eyebrow w-[11%] pl-5 !text-muted-foreground">Póliza</TableHead>
                      <TableHead className="eyebrow w-[26%] !text-muted-foreground">Cliente</TableHead>
                      <TableHead className="eyebrow w-[12%] text-center !text-muted-foreground">Aseguradora</TableHead>
                      <TableHead className="eyebrow w-[15%] text-center !text-muted-foreground">Tipo</TableHead>
                      <TableHead className="eyebrow w-[17%] text-center !text-muted-foreground">Vigencia</TableHead>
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
                        </TableCell>
                        <TableCell className="text-center">
                          <CompanyTag name={policy.companies?.name} />
                        </TableCell>
                        <TableCell className="text-center">
                          <TypeTag tipo={policy.tipo} />
                        </TableCell>
                        <TableCell className="text-center">
                          <span className="inline-flex flex-col items-center font-mono text-xs leading-tight tabular-nums">
                            <span className="font-semibold text-foreground">{formatPolicyDate(policy.vigencia_fin)}</span>
                            <span className="text-[11px] text-muted-foreground">desde {formatPolicyDate(policy.vigencia_inicio)}</span>
                          </span>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            {policy.archivo_urls?.length ? (
                              <a
                                href={resolvePolicyFileUrl(policy.archivo_urls[0])}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-border/70 bg-background/60 px-2 text-xs font-semibold text-primary transition-all duration-200 hover:-translate-y-px hover:border-primary/40 hover:bg-accent hover:shadow-[0_6px_16px_-8px_rgb(31_82_87/.5)]"
                                title={`ABRIR DOCUMENTO${policy.archivo_urls.length > 1 ? ` (+${policy.archivo_urls.length - 1})` : ""}`}
                              >
                                <FileText className="h-3.5 w-3.5" />
                                {policy.archivo_urls.length > 1 ? `+${policy.archivo_urls.length - 1}` : "VER"}
                              </a>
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
                                  <MessageCircle className="h-3.5 w-3.5 text-success-strong" />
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

          {filteredPolicies.length > itemsPerPage && (
            <div className="mt-4 flex items-center justify-between gap-3 border-t pt-4">
              <div className="text-xs text-muted-foreground">
                {(currentPage - 1) * itemsPerPage + 1}–
                {Math.min(currentPage * itemsPerPage, filteredPolicies.length)} DE {filteredPolicies.length}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((previous) => Math.max(1, previous - 1))}
                  disabled={currentPage === 1}
                  aria-label="Página anterior"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-xs font-semibold">{currentPage} / {totalPages}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((previous) => Math.min(totalPages, previous + 1))}
                  disabled={currentPage === totalPages}
                  aria-label="Página siguiente"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
