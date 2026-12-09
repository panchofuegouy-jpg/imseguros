"use client";

import { CompanyTag, TypeTag } from "@/components/brand/insurance-tags"
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import PolicyForm from "@/components/policy-form";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, RefreshCw, Edit, CheckCircle, AlertCircle, Clock, XCircle, Phone, MessageCircle, Upload, FileText, X, User, Wand2, ChevronDown, Search, SlidersHorizontal, CalendarClock } from "lucide-react";
import Link from "next/link";
import { normalizeOcrDate } from "@/lib/ocr-date";
import { generateWhatsAppRenewalLink } from "@/lib/whatsapp-share";
import { PolicyDocPreview } from "@/components/policy-doc-preview";
import { WhatsAppIcon } from "@/components/brand/whatsapp-icon";
import { IsgleasLoader } from "@/components/brand/isgleas-loader";
import { resolvePolicyFileUrl } from "@/lib/policy-file-url";
import { ExpiryBadge } from "@/components/brand/status-badge";
import { daysUntil, formatDate as formatDateUY, formatDateLong } from "@/lib/format";
import {
  POLICY_TYPE_OPTIONS,
  PAYMENT_FREQUENCY_OPTIONS,
  isSameName,
  matchCompanyId,
  matchCurrency,
  matchPaymentFrequency,
  matchPolicyType,
  pickOcrAmount,
  policyTypeLabel,
} from "@/lib/ocr-normalize";

interface Policy {
  id: string;
  numero_poliza: string;
  tipo: string;
  vigencia_inicio: string;
  vigencia_fin: string;
  notas?: string;
  archivo_urls?: string[];
  archivo_url?: string | null;
  status: string;
  client_id: string;
  company_id: string;
  nombre_asegurado?: string;
  documento_asegurado?: string;
  parentesco?: string;
  prima_monto?: number;
  moneda?: string;
  forma_pago?: string;
  numero_factura?: string;
  clients: {
    id: string;
    nombre: string;
    email?: string;
    telefono?: string;
  };
  companies: {
    id: string;
    name: string;
  };
}

interface Company {
  id: string;
  name: string;
}

const STATUS_OPTIONS = [
  { value: 'Pendiente', label: 'Pendiente', color: 'bg-[#ef4444]', activeTab: 'pending' },
  { value: 'Contactado', label: 'Contactado', color: 'bg-primary', activeTab: 'pending' },
  { value: 'En Proceso', label: 'En Proceso', color: 'bg-info-strong', activeTab: 'pending' },
  { value: 'Renovada', label: 'Renovada', color: 'bg-success-strong', activeTab: 'history' },
  { value: 'No Renovada', label: 'No Renovada', color: 'bg-destructive', activeTab: 'pending' },
];

// El filtro tiene que ofrecer los mismos tipos con los que se guardan las
// pólizas: filtrar por un valor que nadie guarda nunca devuelve una lista vacía.
const POLICY_TYPES = POLICY_TYPE_OPTIONS;

export function PoliciesNearExpirationContent() {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [docPreview, setDocPreview] = useState<{ urls: string[]; title: string } | null>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');
  
  // Filtros
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [selectedCompany, setSelectedCompany] = useState("all");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [clientSearchTerm, setClientSearchTerm] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  
  // Dialogo de renovación
  const [renewalDialogOpen, setRenewalDialogOpen] = useState(false);
  const [selectedPolicy, setSelectedPolicy] = useState<Policy | null>(null);


  // Cargar compañías
  const fetchCompanies = async () => {
    try {
      const response = await fetch('/api/companies');
      if (response.ok) {
        const data = await response.json();
        setCompanies(data);
      }
    } catch (error) {
      console.error('Error loading companies:', error);
    }
  };

  // Cargar pólizas
  const fetchPolicies = async () => {
    const params = new URLSearchParams();
    if (selectedMonth && selectedMonth !== 'all') params.append('month', selectedMonth);
    if (selectedCompany && selectedCompany !== 'all') params.append('company', selectedCompany);
    if (selectedType && selectedType !== 'all') params.append('type', selectedType);
    
    // Si estamos en tab de historial, mostrar solo renovadas
    // Si estamos en tab de pendientes, el backend ya excluye las renovadas
    if (activeTab === 'history') {
      params.append('status', 'Renovada');
    } else if (selectedStatus && selectedStatus !== 'all') {
      params.append('status', selectedStatus);
    }

    try {
      const response = await fetch(`/api/policies/near-expiration?${params.toString()}`);
      if (response.ok) {
        const data = await response.json();
        setPolicies(data);
      } else {
        toast.error("No se pudieron cargar las pólizas.");
      }
    } catch (error) {
      console.error('Error loading policies:', error);
      toast.error("Error de conexión al cargar las pólizas.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Actualizar estado de una póliza
  const updatePolicyStatus = async (policyId: string, newStatus: string) => {
    try {
      const response = await fetch(`/api/policies/${policyId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        toast.success(`Estado actualizado a "${newStatus}".`);
        fetchPolicies(); // Recargar la lista
      } else {
        throw new Error('Error al actualizar');
      }
    } catch (error) {
      toast.error("No se pudo actualizar el estado de la póliza.");
    }
  };

  // Manejar renovación de póliza
  const handleRenewal = (policy: Policy) => {
    setSelectedPolicy(policy);
    setRenewalDialogOpen(true);
  };

  // Generar link de WhatsApp con mensaje pre-escrito
  const getWhatsAppLink = (policy: Policy) =>
    generateWhatsAppRenewalLink({
      phone: policy.clients.telefono,
      clientName: policy.clients.nombre,
      policyNumber: policy.numero_poliza,
      policyType: policy.tipo,
      companyName: policy.companies.name,
      daysLeft: getDaysUntilExpiration(policy.vigencia_fin),
      expirationLabel: formatDate(policy.vigencia_fin),
    });

  // Manejar éxito de renovación
  const handleRenewalSuccess = () => {
    setRenewalDialogOpen(false);
    // Sin vaciar selectedPolicy: el cuerpo del diálogo depende de él y se
    // borraría a mitad de la animación de cierre. handleRenewal lo reasigna.
    fetchPolicies();
    toast.success("Póliza renovada exitosamente.");
  };

  // Refrescar datos
  const handleRefresh = () => {
    setRefreshing(true);
    fetchPolicies();
  };

  // Limpiar filtros
  const clearFilters = () => {
    setSelectedMonth("all");
    setSelectedCompany("all");
    setSelectedType("all");
    setSelectedStatus("all");
    setClientSearchTerm("");
    setActiveTab('pending');
  };
  
  // Cambiar tab
  const handleTabChange = async (tab: 'pending' | 'history') => {
    setActiveTab(tab);
    setSelectedStatus('all');
    setSelectedMonth('all');
    setLoading(true);
    
    // Recargar datos del tab
    const params = new URLSearchParams();
    if (selectedCompany && selectedCompany !== 'all') params.append('company', selectedCompany);
    if (selectedType && selectedType !== 'all') params.append('type', selectedType);
    
    if (tab === 'history') {
      params.append('status', 'Renovada');
    }
    
    try {
      const response = await fetch(`/api/policies/near-expiration?${params.toString()}`);
      if (response.ok) {
        const data = await response.json();
        setPolicies(data);
      }
    } catch (error) {
      console.error('Error loading policies:', error);
      toast.error("Error al cargar las pólizas.");
    } finally {
      setLoading(false);
    }
  };

  // Filtrar pólizas por cliente, aseguradora, póliza, notas, tipo, teléfono, etc localmente
  const filteredPolicies = policies.filter(policy => {
    if (clientSearchTerm.trim() === "") return true;
    
    const searchLower = clientSearchTerm.toLowerCase();
    const searchTerm_trim = clientSearchTerm.trim();
    
    return (
      // Búsqueda en nombre del cliente
      policy.clients.nombre.toLowerCase().includes(searchLower) ||
      // Búsqueda en email del cliente
      (policy.clients.email && policy.clients.email.toLowerCase().includes(searchLower)) ||
      // Búsqueda en teléfono del cliente
      (policy.clients.telefono && policy.clients.telefono.includes(searchTerm_trim)) ||
      // Búsqueda en número de póliza
      policy.numero_poliza.toLowerCase().includes(searchLower) ||
      // Búsqueda en aseguradora
      policy.companies.name.toLowerCase().includes(searchLower) ||
      // Búsqueda en tipo de póliza
      policy.tipo.toLowerCase().includes(searchLower) ||
      // Búsqueda en notas
      (policy.notas && policy.notas.toLowerCase().includes(searchLower)) ||
      // Búsqueda en fechas
      policy.vigencia_inicio.includes(searchTerm_trim) ||
      policy.vigencia_fin.includes(searchTerm_trim)
    );
  });

  // Efectos
  useEffect(() => {
    fetchCompanies();
    fetchPolicies();
  }, []);

  useEffect(() => {
    if (!loading) {
      fetchPolicies();
    }
  }, [selectedMonth, selectedCompany, selectedType, selectedStatus, activeTab]);

  // Generar opciones de meses
  const generateMonthOptions = () => {
    const months = [];
    const currentDate = new Date();
    
    for (let i = 0; i < 12; i++) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth() + i, 1);
      const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const label = date.toLocaleDateString('es-ES', { year: 'numeric', month: 'long' });
      months.push({ value, label });
    }
    
    return months;
  };

  // Fechas "AAAA-MM-DD" leídas como fecha local: con new Date() directo se
  // interpretaban en UTC y en Uruguay se mostraba el día anterior.
  const formatDate = (dateString: string) => formatDateUY(dateString);
  const formatShortDate = (dateString: string) => formatDateLong(dateString);
  const getDaysUntilExpiration = (expirationDate: string) => daysUntil(expirationDate) ?? 0;
  // Urgencia: rojo menos de 10 días (o vencida), ámbar hasta 20, verde con margen.
  const dueToneOf = (days: number) => (days < 10 ? 'danger' : days <= 20 ? 'warning' : 'ok') as 'danger' | 'warning' | 'ok';
  const DUE_GROUPS = {
    danger: { title: 'Vencen en menos de 10 días', hint: 'Prioridad' },
    warning: { title: 'Vencen entre 10 y 20 días', hint: 'Próximas' },
    ok: { title: 'Vencen en más de 20 días', hint: 'Con margen' },
  } as const;

  return (
    <div className="space-y-6">
      <PolicyDocPreview
        urls={docPreview?.urls ?? []}
        title={docPreview?.title ?? ''}
        open={!!docPreview}
        onOpenChange={(open) => { if (!open) setDocPreview(null); }}
      />

      {/* Buscador y filtros */}
      {(() => {
        const activeFilters = [selectedCompany, selectedType, ...(activeTab === 'pending' ? [selectedMonth, selectedStatus] : [])].filter((v) => v !== 'all').length;
        return (
      <section className="isg-search" data-open={filtersOpen || undefined}>
        <div className="flex items-center gap-2" data-tour="renewals-search">
          <div className="isg-search__field">
            <Search className="isg-search__icon" aria-hidden />
            <input
              type="text"
              placeholder="Buscar por cliente, aseguradora, póliza o teléfono…"
              value={clientSearchTerm}
              onChange={(e) => setClientSearchTerm(e.target.value)}
              className="isg-search__input"
              aria-label="Buscar pólizas"
            />
            {clientSearchTerm && (
              <button type="button" className="isg-search__clear" onClick={() => setClientSearchTerm("")} aria-label="Borrar búsqueda">
                <X className="size-4" />
              </button>
            )}
          </div>
          <button
            type="button"
            aria-label={filtersOpen ? "Ocultar filtros" : "Mostrar filtros"}
            aria-expanded={filtersOpen}
            aria-controls="renewal-filters"
            title={filtersOpen ? "Ocultar filtros" : "Mostrar filtros"}
            onClick={() => setFiltersOpen((open) => !open)}
            className="isg-search__toggle"
          >
            <SlidersHorizontal className="size-5" />
            <span className="hidden sm:inline">Filtros</span>
            {activeFilters > 0 && <span className="isg-search__badge">{activeFilters}</span>}
          </button>
        </div>

        {/* Panel siempre montado: se abre animando la altura (grid 0fr → 1fr). */}
        <div id="renewal-filters" className="isg-search__panel" inert={!filtersOpen || undefined}>
          <div className="isg-search__panel-inner">
            <div className="isg-search__panel-body">
              <div className="mb-3 flex items-center justify-between">
                <p className="isg-filter__head">Filtros avanzados</p>
                <button type="button" onClick={clearFilters} disabled={activeFilters === 0} className="isg-search__reset">
                  <X className="size-3.5" />
                  Limpiar filtros
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {activeTab === 'pending' && (
                <div>
                  <label className="isg-filter__label">Mes de Vencimiento</label>
                  <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                  <SelectTrigger className="isg-filter__trigger w-full" data-active={selectedMonth !== 'all' || undefined}>
                    <SelectValue placeholder="Todos los meses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Próximos 60 días</SelectItem>
                    {generateMonthOptions().map(month => (
                      <SelectItem key={month.value} value={month.value}>
                        {month.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              )}

              <div>
                <label className="isg-filter__label">Aseguradora</label>
                <Select value={selectedCompany} onValueChange={setSelectedCompany}>
                  <SelectTrigger className="isg-filter__trigger w-full" data-active={selectedCompany !== 'all' || undefined}>
                    <SelectValue placeholder="Todas las aseguradoras" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas</SelectItem>
                    {companies.map(company => (
                      <SelectItem key={company.id} value={company.id}>
                        {company.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="isg-filter__label">Tipo de Póliza</label>
                <Select value={selectedType} onValueChange={setSelectedType}>
                  <SelectTrigger className="isg-filter__trigger w-full" data-active={selectedType !== 'all' || undefined}>
                    <SelectValue placeholder="Todos los tipos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    {POLICY_TYPES.map(type => (
                      <SelectItem key={type} value={type}>
                        {policyTypeLabel(type)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {activeTab === 'pending' && (
                <div>
                  <label className="isg-filter__label">Estado</label>
                  <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                    <SelectTrigger className="isg-filter__trigger w-full" data-active={selectedStatus !== 'all' || undefined}>
                      <SelectValue placeholder="Todos los estados" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos</SelectItem>
                      {STATUS_OPTIONS.filter(s => s.activeTab === 'pending').map(status => (
                        <SelectItem key={status.value} value={status.value}>
                          {status.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
            </div>
          </div>
        </div>
      </section>
        );
      })()}

      {/* Tabla de pólizas */}
      <Card className="gap-4">
        <CardHeader className="px-4">
          {(() => {
            const counts = { danger: 0, warning: 0, ok: 0 };
            if (activeTab === 'pending') filteredPolicies.forEach((p) => { counts[dueToneOf(getDaysUntilExpiration(p.vigencia_fin))]++; });
            return (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <div className="isg-tabs" role="tablist" aria-label="Renovaciones">
                    {([['pending', 'Pendientes'], ['history', 'Renovadas']] as const).map(([key, text]) => (
                      <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={activeTab === key}
                        onClick={() => handleTabChange(key)}
                        className="isg-tabs__tab"
                      >
                        {text}
                        {activeTab === key && <span className="isg-tabs__count">{filteredPolicies.length}</span>}
                      </button>
                    ))}
                  </div>
                  <Button
                    onClick={handleRefresh}
                    disabled={refreshing}
                    variant="outline"
                    size="icon"
                    className="size-9 shrink-0 rounded-xl"
                    aria-label="Actualizar"
                    title="Actualizar"
                  >
                    <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                  </Button>
                </div>
                {activeTab === 'pending' && !loading && (
                  <div className="isg-due-summary">
                    {(['danger', 'warning', 'ok'] as const).map((t) => (
                      <div key={t} className="isg-due-summary__item" data-tone={t}>
                        <strong>{counts[t]}</strong>
                        <span>
                          <span className="isg-due-summary__hint">{DUE_GROUPS[t].hint}</span>
                          <span className="isg-due-summary__title">{t === 'danger' ? '< 10 días' : t === 'warning' ? '10 a 20 días' : '+ de 20 días'}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}
        </CardHeader>
        <CardContent className="px-3 sm:px-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-4 py-16" role="status" aria-live="polite">
              <IsgleasLoader size={64} />
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">Cargando pólizas</p>
            </div>
          ) : filteredPolicies.length === 0 ? (
            <div className="text-center py-8">
              {policies.length === 0 
                ? "No hay pólizas que coincidan con los filtros seleccionados." 
                : "No se encontraron pólizas con ese cliente."}
            </div>
          ) : (
            <>
              {/* Mobile View - Cards */}
              <div className="space-y-3 md:hidden" data-tour="renewals-list">
                {filteredPolicies.map((policy) => {
                  const daysUntilExpiration = getDaysUntilExpiration(policy.vigencia_fin);
                  const isUrgent = daysUntilExpiration <= 7;
                  const tone = dueToneOf(daysUntilExpiration);
                  const currentStatus = STATUS_OPTIONS.find((status) => status.value === policy.status);
                  const waLink = policy.clients.telefono ? getWhatsAppLink(policy) : null;

                  return (
                    <article key={policy.id} className="isg-rc" data-tone={tone}>
                      <div className="isg-rc__body space-y-4 p-4">
                        {/* 1 · Quién y cuánto falta */}
                        <header className="flex items-start gap-3">
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/admin/clientes/${policy.client_id}`}
                              className="block truncate text-[15px] font-semibold leading-snug text-foreground underline-offset-2 hover:underline"
                            >
                              {policy.clients.nombre}
                            </Link>
                            <p className="mt-1 font-mono text-xs text-muted-foreground">
                              Póliza <span className="text-foreground/80">{policy.numero_poliza}</span>
                            </p>
                          </div>
                          <div className="isg-rc__days shrink-0 text-right leading-none">
                            {daysUntilExpiration > 0 ? (
                              <>
                                <span className="font-display text-[28px] font-semibold tabular-nums">{daysUntilExpiration}</span>
                                <span className="mt-1 block font-mono text-[10px] uppercase tracking-[0.12em] opacity-80">
                                  {daysUntilExpiration === 1 ? 'día' : 'días'}
                                </span>
                              </>
                            ) : (
                              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em]">
                                {daysUntilExpiration === 0 ? 'Vence hoy' : 'Vencida'}
                              </span>
                            )}
                          </div>
                        </header>

                        {/* 2 · Datos de la póliza */}
                        <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-[13px]">
                          <div className="min-w-0">
                            <dt className="text-[11px] text-muted-foreground">Aseguradora</dt>
                            <dd className="truncate font-medium text-foreground">{policy.companies.name}</dd>
                          </div>
                          <div className="min-w-0">
                            <dt className="text-[11px] text-muted-foreground">Vence</dt>
                            <dd className="isg-rc__due flex items-center gap-1.5 truncate text-sm font-semibold">
                              <CalendarClock className="size-3.5 shrink-0" aria-hidden />
                              <span className="truncate">{formatShortDate(policy.vigencia_fin)}</span>
                            </dd>
                          </div>
                          <div className="col-span-2 min-w-0">
                            <dt className="sr-only">Tipo</dt>
                            <dd className="min-w-0"><TypeTag tipo={policy.tipo} /></dd>
                          </div>
                        </dl>

                        {/* 3 · Acciones */}
                        <div className="space-y-2 border-t border-border/60 pt-3">
                          <div className="flex gap-2">
                            <Button onClick={() => handleRenewal(policy)} className="h-11 flex-1 gap-2 text-sm font-semibold">
                              <Edit className="size-4" aria-hidden />
                              Renovar
                            </Button>
                            {waLink && (
                              <Button
                                variant="outline"
                                onClick={() => window.open(waLink, '_blank')}
                                aria-label={`WhatsApp a ${policy.clients.nombre}`}
                                title="WhatsApp"
                                className="size-11 bg-card/60 p-0"
                              >
                                <MessageCircle className="size-[18px]" aria-hidden />
                              </Button>
                            )}
                            {policy.clients.telefono && (
                              <Button
                                variant="outline"
                                onClick={() => window.open(`tel:${policy.clients.telefono}`, '_self')}
                                aria-label={`Llamar a ${policy.clients.nombre}`}
                                title="Llamar"
                                className="size-11 bg-card/60 p-0"
                              >
                                <Phone className="size-[18px]" aria-hidden />
                              </Button>
                            )}
                          </div>

                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button
                                type="button"
                                className="flex h-11 w-full items-center justify-between gap-2 rounded-xl px-3 text-sm outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
                              >
                                <span className="text-xs text-muted-foreground">Estado</span>
                                <span className="flex min-w-0 items-center gap-2 font-medium text-foreground">
                                  <span className={`size-2 shrink-0 rounded-full ${currentStatus?.color || "bg-muted-foreground"}`} />
                                  <span className="truncate">{policy.status}</span>
                                  <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                                </span>
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-44">
                              {STATUS_OPTIONS.map((status) => (
                                <DropdownMenuItem
                                  key={status.value}
                                  onClick={() => updatePolicyStatus(policy.id, status.value)}
                                  className="cursor-pointer"
                                  disabled={policy.status === status.value}
                                >
                                  <span className={`mr-2 h-2 w-2 rounded-full ${status.color}`} />
                                  {status.label}
                                </DropdownMenuItem>
                              ))}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Desktop View - Table: 4 columnas para que acciones y estado
                  siempre estén a la vista, sin scroll horizontal. */}
              <div className="hidden md:block" data-tour="renewals-list">
                <Table className="table-fixed isg-due-table">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[21%]">Vence</TableHead>
                      <TableHead className="w-[41%]">Cliente y póliza</TableHead>
                      <TableHead className="w-[15%] text-center">Estado</TableHead>
                      <TableHead className="w-[23%] text-center">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPolicies.map((policy, rowIndex) => {
                      const daysUntilExpiration = getDaysUntilExpiration(policy.vigencia_fin);
                      const dueTone = dueToneOf(daysUntilExpiration);
                      const prev = filteredPolicies[rowIndex - 1];
                      const startsGroup = activeTab === 'pending' && (!prev || dueToneOf(getDaysUntilExpiration(prev.vigencia_fin)) !== dueTone);
                      const groupCount = startsGroup ? filteredPolicies.filter((p) => dueToneOf(getDaysUntilExpiration(p.vigencia_fin)) === dueTone).length : 0;
                      const currentStatus = STATUS_OPTIONS.find((status) => status.value === policy.status);
                      const waLink = policy.clients.telefono ? getWhatsAppLink(policy) : null;
                      const dueDate = new Date(`${policy.vigencia_fin.slice(0, 10)}T00:00:00`);

                      return (
                        <React.Fragment key={policy.id}>
                        {startsGroup && (
                          <TableRow className="isg-due-group hover:bg-transparent" data-tone={dueTone}>
                            <TableCell colSpan={4}>
                              <span className="isg-due-group__dot" aria-hidden />
                              {DUE_GROUPS[dueTone].title}
                              <span className="isg-due-group__count">{groupCount}</span>
                            </TableCell>
                          </TableRow>
                        )}
                        <TableRow className="isg-due-row" data-tone={dueTone}>
                          <TableCell className="whitespace-normal">
                            <div className="isg-due" data-tone={dueTone}>
                              <div className="isg-due__count" aria-hidden>
                                <strong>{daysUntilExpiration < 0 ? Math.abs(daysUntilExpiration) : daysUntilExpiration}</strong>
                                <span>{daysUntilExpiration === 0 ? 'hoy' : Math.abs(daysUntilExpiration) === 1 ? 'día' : 'días'}</span>
                              </div>
                              <div className="min-w-0">
                                <p className="isg-due__label">
                                  {daysUntilExpiration < 0
                                    ? `Venció hace ${Math.abs(daysUntilExpiration)} ${Math.abs(daysUntilExpiration) === 1 ? 'día' : 'días'}`
                                    : daysUntilExpiration === 0 ? 'Vence hoy'
                                    : daysUntilExpiration === 1 ? 'Vence mañana'
                                    : `Vence en ${daysUntilExpiration} días`}
                                </p>
                                <p className="isg-due__date">
                                  <span className="capitalize">{dueDate.toLocaleDateString('es-UY', { weekday: 'short' }).replace('.', '')}</span>{' '}
                                  {dueDate.toLocaleDateString('es-UY', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/\./g, '')}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="whitespace-normal">
                            <Link
                              href={`/admin/clientes/${policy.client_id}`}
                              className="block truncate text-base font-semibold text-foreground hover:text-primary hover:underline"
                            >
                              {policy.clients.nombre}
                            </Link>
                            <div className="isg-meta mt-1.5 flex min-w-0 flex-wrap items-center gap-1.5">
                              <span className="isg-due__chip font-mono">{policy.numero_poliza}</span>
                              <CompanyTag name={policy.companies.name} className="shrink-0" />
                              <TypeTag tipo={policy.tipo} className="shrink-0" />
                              {(() => {
                                const files = policy.archivo_urls?.length ? policy.archivo_urls : policy.archivo_url ? [policy.archivo_url] : [];
                                if (files.length === 0) return null;
                                return (
                                  <button
                                    type="button"
                                    className="isg-docchip shrink-0"
                                    onClick={() => setDocPreview({ urls: Array.from(new Set(files)).map(resolvePolicyFileUrl), title: policy.numero_poliza })}
                                    title="Ver el documento de la póliza"
                                    aria-label={`Ver documento de la póliza ${policy.numero_poliza}`}
                                  >
                                    <FileText className="size-3.5" />
                                    <span>Ver póliza</span>
                                  </button>
                                );
                              })()}
                            </div>
                          </TableCell>
                          <TableCell className="text-center">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button type="button" className="isg-status" aria-label={`Estado: ${currentStatus?.label ?? policy.status}. Cambiar`}>
                                  <span className={`isg-status__dot ${currentStatus?.color || "bg-muted-foreground"}`} />
                                  <span className="truncate">{currentStatus?.label ?? policy.status}</span>
                                  <ChevronDown className="isg-status__chev" aria-hidden />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="center" sideOffset={6} className="isg-status-menu">
                                <p className="isg-status-menu__head">Cambiar estado</p>
                                {STATUS_OPTIONS.map((status) => {
                                  const current = policy.status === status.value;
                                  return (
                                    <DropdownMenuItem
                                      key={status.value}
                                      onClick={() => { if (!current) updatePolicyStatus(policy.id, status.value); }}
                                      className="isg-status-menu__item"
                                      data-current={current || undefined}
                                    >
                                      <span className={`isg-status__dot ${status.color}`} />
                                      <span className="flex-1 truncate">{status.label}</span>
                                      {current && <CheckCircle className="isg-status-menu__check" aria-hidden />}
                                    </DropdownMenuItem>
                                  );
                                })}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                          <TableCell>
                            <div className="isg-acts">
                              {waLink && (
                                <button
                                  type="button"
                                  className="isg-act isg-act--wa"
                                  aria-label={`Escribirle a ${policy.clients.nombre} por WhatsApp`}
                                  title="Avisar por WhatsApp"
                                  onClick={() => window.open(waLink, "_blank")}
                                >
                                  <WhatsAppIcon className="size-[17px]" />
                                </button>
                              )}
                              {policy.clients.telefono && (
                                <button
                                  type="button"
                                  className="isg-act"
                                  aria-label={`Llamar a ${policy.clients.nombre}`}
                                  title="Llamar"
                                  onClick={() => window.open(`tel:${policy.clients.telefono}`, "_self")}
                                >
                                  <Phone className="size-4" />
                                </button>
                              )}
                              <button type="button" className="isg-act isg-act--renew" onClick={() => handleRenewal(policy)}>
                                <RefreshCw className="size-4" />
                                Renovar
                              </button>
                            </div>
                          </TableCell>
                        </TableRow>
                        </React.Fragment>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Dialog de renovación */}
      <Dialog open={renewalDialogOpen} onOpenChange={setRenewalDialogOpen}>
        <DialogContent
          className="h-[calc(100vh-2rem)] max-h-[calc(100vh-2rem)] grid-rows-[auto_minmax(0,1fr)] overflow-hidden p-0!"
          style={{
            maxWidth: "min(72rem, calc(100vw - 3rem))",
            overflow: "hidden",
            padding: 0,
          }}
        >
          <DialogHeader className="border-b px-6 py-5 pr-14">
            <DialogTitle>
              Renovar Póliza: {selectedPolicy?.numero_poliza}
            </DialogTitle>
          </DialogHeader>
          {selectedPolicy && (
            <RenewalForm
              policy={selectedPolicy}
              companies={companies}
              onSuccess={handleRenewalSuccess}
              onCancel={() => setRenewalDialogOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Formulario completo de renovación
function RenewalForm({ policy, companies, onSuccess, onCancel }: {
  policy: Policy;
  companies: Company[];
  onSuccess: () => void;
  onCancel: () => void;
}) {

  const [formData, setFormData] = useState({
    numero_poliza: policy.numero_poliza,
    company_id: policy.company_id || "",
    tipo: policy.tipo || "",
    vigencia_inicio: policy.vigencia_inicio,
    vigencia_fin: policy.vigencia_fin,
    nombre_asegurado: policy.nombre_asegurado || "",
    documento_asegurado: policy.documento_asegurado || "",
    parentesco: policy.parentesco || "Titular",
    prima_monto: policy.prima_monto?.toString() || "",
    moneda: policy.moneda || "UYU",
    forma_pago: policy.forma_pago || "",
    numero_factura: policy.numero_factura || "",
    notas: policy.notas || "",
  });

  const [useClientAsInsured, setUseClientAsInsured] = useState(
    !policy.nombre_asegurado || policy.nombre_asegurado === ""
  );

  const [fileAttachments, setFileAttachments] = useState<Array<{
    id: string; file?: File; url?: string; name: string; size?: number; isExisting?: boolean;
  }>>(() => {
    if (policy.archivo_urls && Array.isArray(policy.archivo_urls)) {
      return policy.archivo_urls.map((url: string, index: number) => ({
        id: `existing-${index}`, url, name: `Archivo ${index + 1}`, isExisting: true,
      }));
    }
    return [];
  });

  const [loading, setLoading] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrFile, setOcrFile] = useState<File | null>(null);

  const formatFileSize = (bytes: number) => (bytes / 1024 / 1024).toFixed(2) + ' MB';

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files || []);
    const allowed = ["application/pdf", "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];

    selectedFiles.forEach(file => {
      if (allowed.includes(file.type)) {
        setFileAttachments(prev => [...prev, {
          id: `new-${Date.now()}-${Math.random()}`, file, name: file.name, size: file.size,
        }]);
      } else {
        toast.error(`${file.name} no es válido. Solo PDF, DOC o DOCX`);
      }
    });
    event.target.value = '';
  };

  const handleOcrFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setOcrFile(file);
    event.target.value = '';

    setOcrLoading(true);
    toast.info("Analizando documento con OCR...");

    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();

      const fileExt = file.name.split('.').pop();
      const filePath = `${policy.client_id}/ocr-renewal-${Date.now()}.${fileExt}`;
      const { data: uploadData, error: uploadError } = await supabase.storage.from('policy-documents').upload(filePath, file);
      if (uploadError) throw uploadError;

      // Ruta autoritativa devuelta por Storage. La URL firmada para n8n se
      // genera en el servidor (service role) dentro de /api/ocr-webhook.
      const storedPath = uploadData?.path ?? filePath;

      const fd = new FormData();
      fd.append('file', file);
      fd.append('clientId', policy.client_id);

      const res = await fetch('/api/ocr/extract', { method: 'POST', body: fd });
      if (!res.ok) {
        let detail = res.statusText;
        try {
          const errBody = await res.json();
          if (errBody?.error) detail = errBody.error;
        } catch { /* respuesta sin JSON */ }
        throw new Error(`Error del servidor OCR (${res.status}): ${detail}`);
      }

      const raw = await res.json();
      const ext = raw.extractedData || raw;

      console.log('OCR extraction result:', {
        extractedKeys: Object.keys(ext),
        hasNumeroPoliza: !!ext.numero_poliza,
        hasTipo: !!ext.tipo,
        hasVigencia: !!ext.vigencia_inicio && !!ext.vigencia_fin,
        extracted: ext,
      });

      // El documento nuevo manda: cada dato que el OCR logra leer pisa al de la
      // póliza anterior. Sólo se conserva el valor previo cuando el documento no
      // informa nada de ese campo.
      const text = (value: any, fallback: string) => {
        const trimmed = value === null || value === undefined ? "" : String(value).trim();
        return trimmed || fallback;
      };

      const prima = pickOcrAmount(ext, [
        "total_a_pagar", "prima_monto", "prima", "monto", "importe", "premio",
      ]);
      const tipo = matchPolicyType(ext.tipo, formData.tipo);
      const companyId = matchCompanyId(ext, companies, formData.company_id);
      const nombreAsegurado = text(ext.nombre_asegurado, formData.nombre_asegurado);

      setFormData(prev => ({
        ...prev,
        numero_poliza: text(ext.numero_poliza, prev.numero_poliza),
        company_id: companyId,
        tipo,
        vigencia_inicio: normalizeOcrDate(ext.vigencia_inicio, prev.vigencia_inicio),
        vigencia_fin: normalizeOcrDate(ext.vigencia_fin, prev.vigencia_fin),
        nombre_asegurado: nombreAsegurado,
        documento_asegurado: text(ext.documento_asegurado, prev.documento_asegurado),
        parentesco: text(ext.parentesco, prev.parentesco || "Titular"),
        prima_monto: prima !== null ? String(prima) : prev.prima_monto,
        moneda: matchCurrency(ext.moneda, prev.moneda || "UYU"),
        forma_pago: matchPaymentFrequency(ext.forma_pago ?? ext.frecuencia_pago, prev.forma_pago),
        numero_factura: text(ext.numero_factura ?? ext.factura, prev.numero_factura),
        notas: text(ext.notas, prev.notas),
      }));

      // Si el documento nombra un asegurado distinto del cliente hay que mostrar
      // esos campos: con el check puesto el submit los manda vacíos y se perdía
      // lo que acababa de leer el OCR.
      if (nombreAsegurado && !isSameName(nombreAsegurado, policy.clients.nombre)) {
        setUseClientAsInsured(false);
      }

      // Agregar el archivo a adjuntos
      setFileAttachments(prev => [...prev, {
        id: `ocr-${Date.now()}`, url: storedPath, name: file.name, isExisting: true,
      }]);

      // Avisar de lo que el documento no informó, para que no parezca que el OCR
      // "no actualizó" cuando en realidad el dato no estaba.
      const missing = [
        !ext.vigencia_fin && "vigencia",
        prima === null && "prima",
        !tipo && "tipo",
      ].filter(Boolean);

      if (missing.length) {
        toast.warning(`Datos extraídos. Revisá a mano: ${missing.join(", ")}.`);
      } else {
        toast.success("Datos extraídos del documento");
      }
    } catch (err: any) {
      toast.error("No se pudo analizar el documento: " + err.message);
    } finally {
      setOcrLoading(false);
    }
  };

  const uploadFile = async (file: File): Promise<string | null> => {
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const fileExt = file.name.split('.').pop();
      const filePath = `policies/${policy.client_id}/${policy.id}-renewal-${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${fileExt}`;
      const { error } = await supabase.storage.from('policy-documents').upload(filePath, file, { cacheControl: '3600', upsert: false });
      if (error) { console.error(error); return null; }
      const { data: { publicUrl } } = supabase.storage.from('policy-documents').getPublicUrl(filePath);
      return publicUrl;
    } catch { return null; }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const archivo_urls: string[] = [];
      for (const att of fileAttachments) {
        if (att.file) {
          const url = await uploadFile(att.file);
          if (url) archivo_urls.push(url);
          else { toast.error(`Error al subir ${att.name}`); return; }
        } else if (att.url) {
          archivo_urls.push(att.url);
        }
      }

      const payload = {
        ...formData,
        archivo_urls,
        status: 'Renovada',
        // Postgres rechaza "" como uuid: sin aseguradora hay que mandar null.
        company_id: formData.company_id || null,
        nombre_asegurado: useClientAsInsured ? "" : formData.nombre_asegurado,
        documento_asegurado: useClientAsInsured ? "" : formData.documento_asegurado,
        parentesco: useClientAsInsured ? "Titular" : formData.parentesco,
        prima_monto: formData.prima_monto !== "" ? parseFloat(formData.prima_monto) : null,
        moneda: formData.moneda || "UYU",
        forma_pago: formData.forma_pago || null,
        numero_factura: formData.numero_factura || null,
        notas: formData.notas || null,
      };

      const res = await fetch(`/api/policies/${policy.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error || `Error al renovar (${res.status})`);
      }

      onSuccess();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al renovar la póliza.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-0 overflow-y-auto px-3 pb-3 sm:px-5 sm:pb-4 lg:overflow-hidden">
      <form onSubmit={handleSubmit} className="grid gap-2 sm:gap-3 pt-3 lg:h-full lg:grid-cols-12 lg:grid-rows-[auto_minmax(0,1fr)_minmax(0,1fr)_auto]">

        {/* OCR Banner */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3 rounded-lg border border-primary/40 bg-black/25 p-2 sm:p-3 lg:col-span-12 text-sm">
          <Wand2 className="h-4 w-4 flex-shrink-0 text-primary mt-0.5 sm:mt-0" />
          <div className="flex-1 min-w-0">
            <p className="font-medium text-foreground text-sm">Cargar documento y extraer datos</p>
            <p className="text-xs text-muted-foreground">El OCR pre-llenará los campos</p>
          </div>
          <label className="cursor-pointer shrink-0">
            <Button type="button" variant="outline" size="sm" disabled={ocrLoading} asChild>
              <span>
                {ocrLoading ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Upload className="h-3 w-3 mr-1" />}
                <span className="hidden sm:inline">{ocrLoading ? "Analizando..." : "OCR"}</span>
              </span>
            </Button>
            <input type="file" className="sr-only" accept=".pdf,.png,.jpg,.jpeg" onChange={handleOcrFileChange} disabled={ocrLoading} />
          </label>
        </div>

        {/* Información General */}
        <div className="space-y-2 sm:space-y-3 rounded-lg border bg-muted/50 p-2.5 sm:p-3 lg:col-span-4">
          <div className="flex items-center gap-2 pb-2 border-b">
            <div className="w-1 h-5 bg-primary rounded-full" />
            <h3 className="text-sm font-semibold">Información</h3>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Póliza <span className="text-destructive">*</span></Label>
              <Input value={formData.numero_poliza} onChange={e => setFormData({ ...formData, numero_poliza: e.target.value })} placeholder="POL-2025-001" required />
            </div>
            <div className="space-y-1">
              <Label>Aseguradora</Label>
              <Select value={formData.company_id} onValueChange={v => setFormData({ ...formData, company_id: v })}>
                <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                <SelectContent className="text-xs">
                  {companies.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label>Tipo <span className="text-destructive">*</span></Label>
              <Select value={formData.tipo} onValueChange={v => setFormData({ ...formData, tipo: v })} required>
                <SelectTrigger><SelectValue placeholder="Seleccionar tipo" /></SelectTrigger>
                <SelectContent className="text-xs">
                  {POLICY_TYPES.map(t => <SelectItem key={t} value={t}>{policyTypeLabel(t)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Vigencia */}
        <div className="space-y-2 sm:space-y-3 rounded-lg border bg-muted/50 p-2.5 sm:p-3 lg:col-span-4">
          <div className="flex items-center gap-2 pb-2 border-b">
            <div className="w-1 h-5 bg-primary rounded-full" />
            <h3 className="text-sm font-semibold">Vigencia</h3>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label>Inicio <span className="text-destructive">*</span></Label>
              <Input type="date" value={formData.vigencia_inicio} onChange={e => setFormData({ ...formData, vigencia_inicio: e.target.value })} required />
            </div>
            <div className="space-y-1">
              <Label>Fin <span className="text-destructive">*</span></Label>
              <Input type="date" value={formData.vigencia_fin} onChange={e => setFormData({ ...formData, vigencia_fin: e.target.value })} required />
            </div>
          </div>
        </div>

        {/* Asegurado */}
        <div className="space-y-2 sm:space-y-3 rounded-lg border bg-muted/50 p-2.5 sm:p-3 lg:col-span-4">
          <div className="flex items-center gap-2 pb-2 border-b">
            <div className="w-1 h-5 bg-primary rounded-full" />
            <h3 className="text-sm font-semibold">Asegurado</h3>
          </div>
          <div className="flex items-center gap-2 rounded-lg border bg-muted/50 p-2">
            <input type="checkbox" id="sameClient" checked={useClientAsInsured} onChange={e => setUseClientAsInsured(e.target.checked)} className="h-4 w-4 rounded" />
            <Label htmlFor="sameClient" className="font-normal cursor-pointer">Mismo que cliente</Label>
          </div>
          {!useClientAsInsured && (
            <div className="space-y-2 rounded-lg border bg-muted/30 p-2">
              <div className="space-y-1">
                <Label>Nombre</Label>
                <Input value={formData.nombre_asegurado} onChange={e => setFormData({ ...formData, nombre_asegurado: e.target.value })} placeholder="Nombre" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label>Documento</Label>
                  <Input value={formData.documento_asegurado} onChange={e => setFormData({ ...formData, documento_asegurado: e.target.value })} placeholder="CI" />
                </div>
                <div className="space-y-1">
                  <Label>Parentesco</Label>
                  <Select value={formData.parentesco} onValueChange={v => setFormData({ ...formData, parentesco: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent className="text-xs">
                      {["Cónyuge","Hijo/a","Padre","Madre","Hermano/a","Familiar","Tercero","Otro"].map(p =>
                        <SelectItem key={p} value={p}>{p}</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Facturación */}
        <div className="space-y-2 sm:space-y-3 rounded-lg border bg-muted/50 p-2.5 sm:p-3 lg:col-span-4">
          <div className="flex items-center gap-2 pb-2 border-b">
            <div className="w-1 h-5 bg-primary rounded-full" />
            <h3 className="text-sm font-semibold">Facturación</h3>
          </div>
          <div className="space-y-2">
            <div className="space-y-1">
              <Label>Prima</Label>
              <div className="flex gap-1">
                <Select value={formData.moneda} onValueChange={v => setFormData({ ...formData, moneda: v })}>
                  <SelectTrigger className="w-16"><SelectValue /></SelectTrigger>
                  <SelectContent className="text-xs">
                    <SelectItem value="UYU">UYU</SelectItem>
                    <SelectItem value="USD">USD</SelectItem>
                    <SelectItem value="EUR">EUR</SelectItem>
                  </SelectContent>
                </Select>
                <Input type="number" min="0" step="0.01" placeholder="0.00" className="flex-1" value={formData.prima_monto} onChange={e => setFormData({ ...formData, prima_monto: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Forma de Pago</Label>
              <Select value={formData.forma_pago} onValueChange={v => setFormData({ ...formData, forma_pago: v })}>
                <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                <SelectContent className="text-xs">
                  {PAYMENT_FREQUENCY_OPTIONS.map(f =>
                    <SelectItem key={f} value={f}>{f}</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>N° Factura</Label>
              <Input placeholder="F-001234" value={formData.numero_factura} onChange={e => setFormData({ ...formData, numero_factura: e.target.value })} />
            </div>
          </div>
        </div>

        {/* Documentos */}
        <div className="space-y-2 sm:space-y-3 rounded-lg border bg-muted/50 p-2.5 sm:p-3 lg:col-span-4">
          <div className="flex items-center gap-2 pb-2 border-b">
            <div className="w-1 h-5 bg-primary rounded-full" />
            <h3 className="text-sm font-semibold">Documentos</h3>
          </div>
          <div className="rounded-lg border-2 border-dashed border-border bg-muted/20 p-2 text-center transition-colors hover:border-primary/50">
            <Upload className="mx-auto mb-1 h-4 w-4 text-muted-foreground" />
            <label htmlFor="renewal-file-upload" className="cursor-pointer font-medium hover:text-primary transition-colors">
              Cargar archivos
              <input id="renewal-file-upload" type="file" multiple className="sr-only" accept=".pdf,.doc,.docx" onChange={handleFileChange} />
            </label>
            <p className="text-xs text-muted-foreground mt-1">PDF, DOC, DOCX</p>
          </div>
          {fileAttachments.length > 0 && (
            <div className="max-h-20 space-y-1 overflow-y-auto">
              {fileAttachments.map(att => (
                <div key={att.id} className="flex items-center justify-between rounded border bg-muted/30 p-1.5 gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="h-3 w-3 text-primary flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{att.name}</p>
                      <p className="text-muted-foreground">
                        {att.size ? formatFileSize(att.size) : 'Existente'}
                      </p>
                    </div>
                  </div>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setFileAttachments(prev => prev.filter(f => f.id !== att.id))} className="text-muted-foreground hover:text-destructive p-0 h-5 w-5">
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Notas */}
        <div className="space-y-1 rounded-lg border bg-muted/50 p-2.5 sm:p-3 lg:col-span-4">
          <Label>Notas</Label>
          <Textarea value={formData.notas} onChange={e => setFormData({ ...formData, notas: e.target.value })} placeholder="Observaciones..." rows={2} className="resize-none" />
        </div>

        {/* Botones */}
        <div className="flex justify-end gap-2 border-t pt-2 sm:pt-3 lg:col-span-12">
          <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>Cancelar</Button>
          <Button type="submit" disabled={loading}>
            {loading ? <><Loader2 className="h-3 w-3 mr-1 animate-spin" />Renovando</> : "Renovar"}
          </Button>
        </div>
      </form>
    </div>
  );
}
