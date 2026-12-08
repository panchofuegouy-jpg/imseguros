import { AdminLayout } from "@/components/admin-layout"

/** El shell (barra lateral y superior) se monta una sola vez y queda fijo al cambiar de página. */
export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <AdminLayout>{children}</AdminLayout>
}
