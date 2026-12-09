"use client"

import React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Upload, FileText, X, User } from 'lucide-react'
import { createClient } from "@/lib/supabase/client"
import { CompanyLogo } from "@/components/brand/insurance-tags"

interface PolicyFormProps {
  clients: Array<{ id: string; nombre: string }>
  companies: Array<{ id: string; name: string }>
  onSubmit: (policyData: any) => void
  initialData?: any
  /** Cierra el diálogo o drawer que contiene el formulario. */
  onCancel?: () => void
}

interface FileAttachment {
  id: string
  file?: File
  url?: string
  name: string
  size?: number
}

const POLICY_TYPES = [
  { value: "Auto", label: "Auto" },
  { value: "Motos", label: "Motos" },
  { value: "Camiones", label: "Camiones" },
  { value: "Taxi", label: "Taxi" },
  { value: "Vida", label: "Vida" },
  { value: "Hogar", label: "Hogar" },
  { value: "Alquiler", label: "Garantía de alquiler" },
  { value: "Salud", label: "Salud" },
  { value: "Empresarial", label: "Empresarial" },
  { value: "Agricola", label: "Agrícola" },
  { value: "Lancha", label: "Lancha" },
  { value: "Otro", label: "Otro" },
]

const PARENTESCOS = ["Titular", "Cónyuge", "Hijo/a", "Padre", "Madre", "Hermano/a", "Familiar", "Tercero", "Otro"]

/** Nombre legible de un adjunto guardado: el archivo de la URL, sin el prefijo de id. */
function nameFromUrl(url: string, index: number) {
  try {
    const raw = decodeURIComponent(url.split("?")[0].split("/").pop() || "")
    return raw || `Documento ${index + 1}`
  } catch {
    return `Documento ${index + 1}`
  }
}

/** Bloque del formulario: título con acento y contenido. */
function Section({ title, icon, children, className }: { title: string; icon?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`isg-form__section ${className ?? ""}`}>
      <h3 className="isg-form__title">
        <span className="isg-form__titlebar" aria-hidden />
        {icon}
        {title}
      </h3>
      <div className="space-y-4">{children}</div>
    </section>
  )
}

function Field({ label, htmlFor, required, children, className }: { label: string; htmlFor?: string; required?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <div className={`min-w-0 space-y-1.5 ${className ?? ""}`}>
      <Label htmlFor={htmlFor} className="isg-form__label">
        {label}
        {required && <span className="text-destructive" aria-hidden> *</span>}
      </Label>
      {children}
    </div>
  )
}

export default function PolicyForm({ clients, companies, onSubmit, initialData, onCancel }: PolicyFormProps) {
  const [formData, setFormData] = useState({
    client_id: initialData?.client_id || "",
    company_id: initialData?.company_id || "",
    numero_poliza: initialData?.numero_poliza || "",
    tipo: initialData?.tipo || "",
    vigencia_inicio: initialData?.vigencia_inicio || "",
    vigencia_fin: initialData?.vigencia_fin || "",
    nombre_asegurado: initialData?.nombre_asegurado || "",
    documento_asegurado: initialData?.documento_asegurado || "",
    parentesco: initialData?.parentesco || "",
    notas: initialData?.notas || "",
    // Facturación
    prima_monto: initialData?.prima_monto?.toString() || "",
    moneda: initialData?.moneda || "UYU",
    forma_pago: initialData?.forma_pago || "",
    numero_factura: initialData?.numero_factura || "",
  })

  const [fileAttachments, setFileAttachments] = useState<FileAttachment[]>(() => {
    if (initialData?.archivo_urls && Array.isArray(initialData.archivo_urls)) {
      return initialData.archivo_urls.map((url: string, index: number) => ({
        id: `existing-${index}`,
        url,
        name: nameFromUrl(url, index),
      }))
    }
    // Handle legacy single archivo_url
    if (initialData?.archivo_url) {
      return [{
        id: 'existing-0',
        url: initialData.archivo_url,
        name: nameFromUrl(initialData.archivo_url, 0),
      }]
    }
    return []
  })

  const [uploading, setUploading] = useState(false)
  const [useClientAsInsured, setUseClientAsInsured] = useState(
    initialData ? initialData.nombre_asegurado === "" : true
  )

  const supabase = createClient()

  // Obtener el nombre del cliente seleccionado
  const selectedClient = clients.find(client => client.id === formData.client_id)

  // Actualizar el nombre del asegurado automáticamente si está marcada la opción
  React.useEffect(() => {
    if (useClientAsInsured && selectedClient) {
      setFormData(prev => ({
        ...prev,
        nombre_asegurado: "",
        documento_asegurado: "",
        parentesco: "Titular"
      }))
    }
  }, [useClientAsInsured, selectedClient])

  const [dragging, setDragging] = useState(false)

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    addFiles(Array.from(event.target.files || []))
    // Reset input
    event.target.value = ''
  }

  const addFiles = (selectedFiles: File[]) => {

    selectedFiles.forEach(file => {
      // Validate file type (PDF, DOC, DOCX)
      const allowedTypes = [
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ]

      if (allowedTypes.includes(file.type)) {
        const newAttachment: FileAttachment = {
          id: `new-${Date.now()}-${Math.random()}`,
          file,
          name: file.name,
          size: file.size
        }

        setFileAttachments(prev => [...prev, newAttachment])
      } else {
        alert(`El archivo ${file.name} no es válido. Por favor selecciona archivos PDF, DOC o DOCX`)
      }
    })
  }

  const uploadFile = async (file: File, policyId: string, clientId: string): Promise<string | null> => {
    console.log("PolicyForm: Attempting to upload file:", file.name, "for policy ID:", policyId, "and client ID:", clientId);
    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${policyId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${fileExt}`;
      const filePath = `policies/${clientId}/${fileName}`;
      console.log("PolicyForm: File path for upload:", filePath);

      const { data, error } = await supabase.storage.from("policy-documents").upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
      })

      if (error) {
        console.error("PolicyForm: Error uploading file to Supabase Storage:", error)
        return null
      }
      console.log("PolicyForm: File uploaded successfully. Data:", data);

      const { data: publicUrlData } = supabase.storage.from("policy-documents").getPublicUrl(filePath)
      console.log("PolicyForm: Public URL data:", publicUrlData);

      return publicUrlData.publicUrl
    } catch (error) {
      console.error("PolicyForm: Unhandled error in uploadFile:", error)
      return null
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    console.log("PolicyForm: Form submitted. Current form data:", formData);
    console.log("PolicyForm: File attachments:", fileAttachments);

    try {
      setUploading(true)
      const archivo_urls: string[] = []

      // Upload new files and collect existing URLs
      for (const attachment of fileAttachments) {
        if (attachment.file) {
          // New file to upload
          console.log("PolicyForm: New file detected, attempting upload...");
          const tempPolicyId = initialData?.id || `temp-${Date.now()}`;
          const uploadedUrl = await uploadFile(attachment.file, tempPolicyId, formData.client_id);

          if (uploadedUrl) {
            archivo_urls.push(uploadedUrl);
          } else {
            alert(`Error al subir el archivo ${attachment.name}. Por favor, revisa la consola para más detalles.`);
            return;
          }
        } else if (attachment.url) {
          // Existing file URL
          archivo_urls.push(attachment.url);
        }
      }

      const policyData = {
        ...formData,
        archivo_urls,
        // Si useClientAsInsured es true, enviamos valores vacíos para que se use el cliente
        nombre_asegurado: useClientAsInsured ? "" : formData.nombre_asegurado,
        documento_asegurado: useClientAsInsured ? "" : formData.documento_asegurado,
        parentesco: useClientAsInsured ? "Titular" : formData.parentesco,
        // Facturación: convertir prima_monto a número o null
        prima_monto: formData.prima_monto !== "" ? parseFloat(formData.prima_monto) : null,
        moneda: formData.moneda || "UYU",
        forma_pago: formData.forma_pago || null,
        numero_factura: formData.numero_factura || null,
      }
      console.log("PolicyForm: Submitting policy data to parent component:", policyData);

      onSubmit(policyData)
    } catch (error) {
      console.error("PolicyForm: Error submitting form (PolicyForm):", error)
      alert("Error al guardar la póliza")
    } finally {
      setUploading(false)
    }
  }

  const removeFile = (fileId: string) => {
    setFileAttachments(prev => prev.filter(file => file.id !== fileId))
  }

  const formatFileSize = (bytes: number) => {
    return (bytes / 1024 / 1024).toFixed(2) + ' MB'
  }

  // Un tipo guardado que no está en la lista (p. ej. "Motor Cycles" del OCR) se
  // agrega como opción para que el campo no aparezca vacío.
  const typeOptions = formData.tipo && !POLICY_TYPES.some((t) => t.value === formData.tipo)
    ? [{ value: formData.tipo, label: formData.tipo }, ...POLICY_TYPES]
    : POLICY_TYPES

  const parentescoOptions = formData.parentesco && !PARENTESCOS.includes(formData.parentesco)
    ? [formData.parentesco, ...PARENTESCOS]
    : PARENTESCOS

  const FORMAS_PAGO = ["Mensual", "Bimestral", "Trimestral", "Semestral", "Anual", "Contado"]
  const formaPagoOptions = formData.forma_pago && !FORMAS_PAGO.includes(formData.forma_pago)
    ? [formData.forma_pago, ...FORMAS_PAGO]
    : FORMAS_PAGO

  const trigger = "isg-form__control w-full"

  return (
    <form onSubmit={handleSubmit} className="isg-form">
      <div className="isg-form__body">
        {/* Columna principal */}
        <div className="space-y-4">
          <Section title="Póliza">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Número de póliza" htmlFor="numero_poliza" required>
                <Input
                  id="numero_poliza"
                  className="isg-form__control font-mono"
                  value={formData.numero_poliza}
                  onChange={(e) => setFormData({ ...formData, numero_poliza: e.target.value })}
                  placeholder="Ej: POL-2024-001"
                  required
                />
              </Field>
              <Field label="Tipo de póliza" required>
                <Select value={formData.tipo} onValueChange={(value) => setFormData({ ...formData, tipo: value })} required>
                  <SelectTrigger className={trigger} aria-label="Tipo de póliza">
                    <SelectValue placeholder="Elegí el tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    {typeOptions.map((t) => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Aseguradora">
                <Select value={formData.company_id} onValueChange={(value) => setFormData({ ...formData, company_id: value })}>
                  <SelectTrigger className={trigger} aria-label="Aseguradora">
                    <SelectValue placeholder="Elegí la aseguradora" />
                  </SelectTrigger>
                  <SelectContent>
                    {companies.map((company) => (
                      <SelectItem key={company.id} value={company.id}>
                        <span className="flex items-center gap-2.5">
                          <CompanyLogo name={company.name} />
                          {company.name}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Cliente gestor" required>
                <Select value={formData.client_id} onValueChange={(value) => setFormData({ ...formData, client_id: value })} required>
                  <SelectTrigger className={trigger} aria-label="Cliente gestor">
                    <SelectValue placeholder="Elegí un cliente" />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map((client) => (
                      <SelectItem key={client.id} value={client.id}>{client.nombre}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Inicio de vigencia" htmlFor="vigencia_inicio" required>
                <Input
                  id="vigencia_inicio"
                  type="date"
                  className="isg-form__control"
                  value={formData.vigencia_inicio}
                  onChange={(e) => setFormData({ ...formData, vigencia_inicio: e.target.value })}
                  required
                />
              </Field>
              <Field label="Fin de vigencia" htmlFor="vigencia_fin" required>
                <Input
                  id="vigencia_fin"
                  type="date"
                  className="isg-form__control"
                  value={formData.vigencia_fin}
                  min={formData.vigencia_inicio || undefined}
                  onChange={(e) => setFormData({ ...formData, vigencia_fin: e.target.value })}
                  required
                />
              </Field>
            </div>
          </Section>

          <Section title="Asegurado" icon={<User className="h-4 w-4 text-primary" aria-hidden />}>
            <label htmlFor="useClientAsInsured" className="isg-form__check">
              <input
                type="checkbox"
                id="useClientAsInsured"
                checked={useClientAsInsured}
                onChange={(e) => setUseClientAsInsured(e.target.checked)}
                className="h-4 w-4 shrink-0 accent-[var(--primary)]"
              />
              <span className="min-w-0">
                <span className="block text-sm font-medium">El asegurado es el cliente gestor</span>
                {useClientAsInsured && selectedClient && (
                  <span className="block truncate text-xs text-muted-foreground">{selectedClient.nombre} · Titular</span>
                )}
              </span>
            </label>

            {!useClientAsInsured && (
              <div className="grid gap-4 sm:grid-cols-[1.6fr_1fr_1fr]">
                <Field label="Nombre del asegurado" htmlFor="nombre_asegurado" required>
                  <Input
                    id="nombre_asegurado"
                    className="isg-form__control"
                    value={formData.nombre_asegurado}
                    onChange={(e) => setFormData({ ...formData, nombre_asegurado: e.target.value })}
                    placeholder="Nombre completo"
                    required={!useClientAsInsured}
                  />
                </Field>
                <Field label="Documento" htmlFor="documento_asegurado">
                  <Input
                    id="documento_asegurado"
                    className="isg-form__control"
                    value={formData.documento_asegurado}
                    onChange={(e) => setFormData({ ...formData, documento_asegurado: e.target.value })}
                    placeholder="CI"
                    inputMode="numeric"
                  />
                </Field>
                <Field label="Parentesco" required>
                  <Select
                    value={formData.parentesco}
                    onValueChange={(value) => setFormData({ ...formData, parentesco: value })}
                    required={!useClientAsInsured}
                  >
                    <SelectTrigger className={trigger} aria-label="Parentesco">
                      <SelectValue placeholder="Elegí" />
                    </SelectTrigger>
                    <SelectContent>
                      {parentescoOptions.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </Field>
              </div>
            )}
          </Section>

          <Section title="Notas">
            <Textarea
              id="notas"
              aria-label="Notas"
              value={formData.notas}
              onChange={(e) => setFormData({ ...formData, notas: e.target.value })}
              placeholder="Matrícula, vehículo, coberturas, observaciones…"
              rows={5}
              className="isg-form__control min-h-28 resize-y leading-relaxed"
            />
          </Section>
        </div>

        {/* Columna lateral */}
        <div className="space-y-4">
          <Section title="Facturación">
            <Field label="Prima / monto facturado" htmlFor="prima_monto">
              <div className="isg-form__money">
                <Select value={formData.moneda} onValueChange={(value) => setFormData({ ...formData, moneda: value })}>
                  <SelectTrigger className="isg-form__currency" aria-label="Moneda">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UYU">UYU</SelectItem>
                    <SelectItem value="USD">USD</SelectItem>
                    <SelectItem value="EUR">EUR</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  id="prima_monto"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  placeholder="0,00"
                  className="isg-form__amount"
                  value={formData.prima_monto}
                  onChange={(e) => setFormData({ ...formData, prima_monto: e.target.value })}
                />
              </div>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Forma de pago">
                <Select value={formData.forma_pago} onValueChange={(value) => setFormData({ ...formData, forma_pago: value })}>
                  <SelectTrigger className={trigger} aria-label="Forma de pago">
                    <SelectValue placeholder="Elegí" />
                  </SelectTrigger>
                  <SelectContent>
                    {formaPagoOptions.map((f) => (
                      <SelectItem key={f} value={f}>{f}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="N° factura / recibo" htmlFor="numero_factura">
                <Input
                  id="numero_factura"
                  placeholder="F-001234"
                  className="isg-form__control"
                  value={formData.numero_factura}
                  onChange={(e) => setFormData({ ...formData, numero_factura: e.target.value })}
                />
              </Field>
            </div>
          </Section>

          <Section title="Documentos">
            <label
              htmlFor="file-upload"
              className="isg-form__drop"
              data-dragging={dragging || undefined}
              onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(Array.from(e.dataTransfer.files)) }}
            >
              <span className="isg-form__dropicon" aria-hidden><Upload /></span>
              <span className="text-sm font-medium">Arrastrá o <span className="text-primary underline-offset-2 hover:underline">elegí archivos</span></span>
              <span className="text-xs text-muted-foreground">PDF, DOC o DOCX · hasta 10 MB</span>
              <input
                id="file-upload"
                name="file-upload"
                type="file"
                multiple
                className="sr-only"
                accept=".pdf,.doc,.docx"
                onChange={handleFileChange}
              />
            </label>

            {fileAttachments.length > 0 && (
              <ul className="space-y-2" aria-label="Archivos adjuntos">
                {fileAttachments.map((attachment) => (
                  <li key={attachment.id} className="isg-form__file">
                    <span className="isg-form__fileicon" aria-hidden><FileText /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium" title={attachment.name}>{attachment.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {attachment.size ? `${formatFileSize(attachment.size)} · nuevo` : "Ya guardado"}
                      </span>
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeFile(attachment.id)}
                      className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                      aria-label={`Quitar ${attachment.name}`}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>

      <footer className="isg-form__footer">
        {onCancel && (
          <Button type="button" variant="outline" className="h-10 w-full sm:w-auto" onClick={onCancel}>
            Cancelar
          </Button>
        )}
        <Button type="submit" disabled={uploading} className="h-10 w-full sm:w-auto sm:min-w-40">
          {uploading ? "Guardando…" : initialData ? "Guardar cambios" : "Crear póliza"}
        </Button>
      </footer>
    </form>
  )
}
