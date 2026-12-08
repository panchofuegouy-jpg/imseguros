import { ImageResponse } from "next/og"
import { readFile } from "fs/promises"
import path from "path"
import { createAdminClient } from "@/lib/supabase/server"
import { resolvePoliciesShare } from "@/lib/policy-share"

// Vista previa del link (WhatsApp, etc.): logo de Isgleas Seguros y nombre del cliente.

export const runtime = "nodejs"
export const alt = "Tus pólizas · Isgleas Seguros"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default async function Image({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const share = await resolvePoliciesShare(token)

  let nombre = ""
  let cantidad = 0
  if (share) {
    const { clientId, policyIds } = share
    const supabase = createAdminClient()
    const today = new Date().toISOString().slice(0, 10)
    let countQuery = supabase.from("policies").select("id", { count: "exact", head: true }).eq("client_id", clientId).gte("vigencia_fin", today)
    if (policyIds) countQuery = countQuery.in("id", policyIds)
    const [{ data: client }, { count }] = await Promise.all([
      supabase.from("clients").select("nombre").eq("id", clientId).single(),
      countQuery,
    ])
    nombre = client?.nombre ?? ""
    cantidad = count ?? 0
  }

  // Logo horizontal en negativo (manual v2.0), generado en PNG en public/brand.
  const toDataUrl = async (file: string) =>
    `data:image/png;base64,${(await readFile(path.join(process.cwd(), "public", file))).toString("base64")}`
  const logo = await toDataUrl("brand/isgleas-logo-negativo.png")

  // WhatsApp recorta los costados de la vista previa: todo va centrado en el medio de la imagen.
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#102a2c",
          color: "#ffffff",
          fontFamily: "sans-serif",
          textAlign: "center",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} alt="" width={320} height={100} />
        <div style={{ width: 14, height: 14, background: "#f4b63f", boxShadow: "0 0 18px #f4b63f", marginTop: 40, marginBottom: 30 }} />
        <div style={{ fontSize: 32, color: "#9fb1ae" }}>
          {cantidad === 1 ? "Tu póliza vigente" : cantidad > 1 ? `Tus ${cantidad} pólizas vigentes` : "Tus pólizas"}
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            maxWidth: 640,
            fontSize: nombre.length > 18 ? 52 : 64,
            lineHeight: 1.15,
            marginTop: 10,
          }}
        >
          {nombre || "Isgleas Seguros"}
        </div>
      </div>
    ),
    size,
  )
}
