import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { isNextResponse, requireAdmin } from "@/lib/admin-guard"
import { summarizePolicyNotes } from "@/lib/policy-summary"

/** PostgREST interpreta comas y paréntesis dentro de `.or(...)`. */
function escapeIlike(value: string) {
  return value.replace(/[\\%_(),.]/g, (character) => `\\${character}`)
}

/**
 * Listado de pólizas para los selectores de siniestros y cobranza. Devuelve lo
 * mínimo para identificar una póliza —número, tipo, titular y compañía— y no el
 * registro completo, que incluye notas y archivos.
 */
export async function GET(request: NextRequest) {
  const session = await requireAdmin()
  if (isNextResponse(session)) return session

  const params = request.nextUrl.searchParams
  const supabase = await createClient()

  let query = supabase
    .from("policies")
    .select("id, numero_poliza, tipo, vigencia_fin, status, notas, clients(id, nombre, documento), companies(id, name)")

  const clientId = params.get("client_id")
  if (clientId) query = query.eq("client_id", clientId)

  const search = params.get("q")?.trim()
  if (search) {
    const safe = escapeIlike(search)
    // Además del número y el asegurado: el cliente (nombre o documento) y la
    // matrícula, que vive en las notas ("Matrícula: ABC1234."). La matrícula se
    // busca también sin espacios ni guiones, por si se escribe "ABC 1234".
    const { data: clientMatches } = await supabase
      .from("clients")
      .select("id")
      .or(`nombre.ilike.%${safe}%,documento.ilike.%${safe}%`)
      .limit(200)
    const clientIds = (clientMatches ?? []).map((c) => c.id)
    const compact = escapeIlike(search.replace(/[\s-]/g, ""))
    const filters = [
      `numero_poliza.ilike.%${safe}%`,
      `nombre_asegurado.ilike.%${safe}%`,
      `documento_asegurado.ilike.%${safe}%`,
      `notas.ilike.%${safe}%`,
      ...(compact && compact !== safe ? [`notas.ilike.%${compact}%`] : []),
      ...(clientIds.length ? [`client_id.in.(${clientIds.join(",")})`] : []),
    ]
    query = query.or(filters.join(","))
  }

  const requestedLimit = Number(params.get("limit") || 20)
  const limit = Number.isInteger(requestedLimit) ? Math.min(Math.max(requestedLimit, 1), 50) : 20

  const { data, error } = await query.order("vigencia_fin", { ascending: false }).limit(limit)
  if (error) return NextResponse.json({ error: "No se pudieron cargar las pólizas" }, { status: 500 })
  // Las notas no salen: solo un resumen corto del bien asegurado (vehículo y matrícula, o dirección).
  const rows = (data || []).map(({ notas, ...policy }) => ({ ...policy, bien: summarizePolicyNotes(notas) }))
  return NextResponse.json({ data: rows })
}
