/**
 * Resumen corto del bien asegurado a partir de las notas de la póliza
 * (las arma el OCR: "Matrícula: ABC123. Vehículo MARCA MODELO año 2020, …"
 * o la dirección del inmueble). Devuelve null si no hay nada útil.
 */
export type PolicySummary = { kind: "vehiculo" | "inmueble" | "otro"; text: string; extra?: string }

export function summarizePolicyNotes(notas?: string | null): PolicySummary | null {
  const raw = (notas ?? "").replace(/\s+/g, " ").trim()
  if (!raw) return null

  const plate = raw.match(/matr[ií]cula:?\s*([A-Z0-9-]{4,10})/i)?.[1]
  const matricula = plate && !/desconocid/i.test(plate) ? plate.toUpperCase() : undefined
  // Toma la mención "Vehículo …" que describe el auto (no "Vehículo nuevo: MATRÍCULA").
  const mentions = [...raw.matchAll(/veh[ií]culo:?\s+(.+?)(?=,\s|\.\s|;|$)/gi)]
    .map((m) => m[1].trim())
    .filter((t) => !/^(nuevo|anterior)\b/i.test(t))
  const vehicle = mentions[0]
  if (vehicle || matricula) {
    const year = vehicle?.match(/\ba[ñn]o\s+(\d{4})/i)?.[1] ?? raw.match(/a[ñn]o:?\s*(\d{4})/i)?.[1]
    const name = vehicle?.replace(/,?\s*a[ñn]o\s+\d{4}.*/i, "").replace(/\bmarca\s+/i, "").trim()
    const text = [name, year].filter(Boolean).join(" · ") || "Vehículo"
    return { kind: "vehiculo", text: clip(text), extra: matricula }
  }

  const address =
    raw.match(/(?:ubicaci[oó]n|domicilio|direcci[oó]n)(?: del (?:riesgo|inmueble))?:\s*(.+?)(?=\.\s|$)/i)?.[1] ??
    raw.match(/(?:vivienda|inmueble|ubicad[oa]|direcci[oó]n|domicilio)[^,.]*?\s(?:en|:)\s+(.+?)(?=\.\s|$)/i)?.[1] ??
    raw.match(/\b((?:Av\.?|Avenida|Calle|Bvar\.?|Bulevar|Ruta|Camino)\s[^.]+?)(?=\.\s|$)/i)?.[1]
  if (address) return { kind: "inmueble", text: clip(address.replace(/,\s*$/, "")) }

  // Sin datos claros: primera frase útil (salteando "Matrícula: DESCONOCIDO.").
  const first = raw.split(/(?<=\.)\s/).map((t) => t.replace(/\.$/, "").trim()).find((t) => t && !/^matr[ií]cula:/i.test(t))
  return first ? { kind: "otro", text: clip(first) } : null
}

function clip(s: string, n = 60) {
  return s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s
}
