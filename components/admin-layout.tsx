"use client"

import React, { createContext, useContext, useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { FileSignature,
  BarChart3,
  Cake,
  CalendarClock,
  FileText,
  HandCoins,
  Home,
  Plus,
  ShieldAlert,
  Users,
} from "lucide-react"
import { getCurrentUser, signOut } from "@/lib/auth"
import { Button } from "@/components/ui/button"
import { LoadingScreen } from "@/components/ui/spinner"
import { AppShell, type NavGroup, type NavItem } from "@/components/shell/app-shell"
import { GlobalSearch } from "@/components/shell/global-search"
import { HelpPanel } from "@/components/help/help-panel"
import { hasSeenTour, startTour } from "@/components/help/tour"
import { CreateClientDialog } from "@/components/create-client-dialog"
import { ShellUserContext } from "@/components/shell/user-context"

interface AdminLayoutProps {
  children: React.ReactNode
  /** @deprecated El título va en la página con <PageHeader>. Se mantiene por compatibilidad. */
  headerTitle?: string
  headerDescription?: string
}

const inicio: NavItem = { name: "Inicio", href: "/admin", icon: Home }
const clientes: NavItem = { name: "Clientes", href: "/admin/clientes", icon: Users }
const polizas: NavItem = { name: "Pólizas", href: "/admin/polizas", icon: FileText }
const porVencer: NavItem = { name: "Por vencer", href: "/admin/polizas/por-vencer", icon: CalendarClock }
const propuestas: NavItem = { name: "Propuestas", href: "/admin/polizas/propuestas", icon: FileSignature }
const cobranza: NavItem = { name: "Cobranza", href: "/admin/cobranza", icon: HandCoins }

const NAV_GROUPS: NavGroup[] = [
  { label: "Día a día", items: [inicio, clientes, polizas, porVencer, propuestas] },
  {
    label: "Gestión",
    items: [
      cobranza,
      { name: "Siniestros", href: "/admin/siniestros", icon: ShieldAlert },
      { name: "Cumpleaños", href: "/admin/cumpleanos", icon: Cake },
      { name: "Facturación", href: "/admin/facturacion", icon: BarChart3 },
    ],
  },
]

const MOBILE_TABS: NavItem[] = [inicio, clientes, porVencer, cobranza]

/** true cuando el shell ya está montado por app/admin/layout.tsx: las páginas no lo vuelven a montar. */
const ShellMounted = createContext(false)

// Usuario en memoria: al volver a montar (otra pestaña del navegador, recarga parcial) no se espera de nuevo.
let cachedUser: any = null

export function AdminLayout(props: AdminLayoutProps) {
  const mounted = useContext(ShellMounted)
  if (mounted) return <>{props.children}</>
  return <AdminShell {...props} />
}

function AdminShell({ children }: AdminLayoutProps) {
  const [user, setUser] = useState<any>(cachedUser)
  const [newClientOpen, setNewClientOpen] = useState(false)
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    async function checkUser() {
      const userData = await getCurrentUser()
      if (!userData || userData.profile?.role !== "admin") {
        router.push("/login")
        return
      }
      cachedUser = userData
      setUser(userData)
    }
    checkUser()
  }, [router])

  // La primera vez que entra al Inicio, el recorrido de bienvenida arranca solo.
  useEffect(() => {
    if (!user || pathname !== "/admin" || hasSeenTour("bienvenida")) return
    const timeout = setTimeout(() => startTour("bienvenida"), 900)
    return () => clearTimeout(timeout)
  }, [user, pathname])

  const handleSignOut = async () => {
    cachedUser = null
    await signOut()
    router.push("/login")
  }

  const displayName =
    user?.profile?.nombre ||
    user?.profile?.name ||
    user?.user?.user_metadata?.full_name ||
    user?.user?.user_metadata?.name ||
    user?.user?.email?.split("@")[0] ||
    "Usuario"

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <LoadingScreen label="Preparando tu panel" className="min-h-screen" />
      </div>
    )
  }

  return (
    <ShellUserContext.Provider value={{ displayName }}>
    <AppShell
      groups={NAV_GROUPS}
      mobileTabs={MOBILE_TABS}
      userName={displayName}
      userRole="Administración"
      onSignOut={handleSignOut}
      pageActionsId="admin-topbar-actions"
      topbar={
        <>
          <div className="min-w-0 flex-1">
            <GlobalSearch />
          </div>
          <Button data-tour="new" onClick={() => setNewClientOpen(true)} className="h-10 rounded-xl bg-gradient-to-b from-[#2f6f73] to-[#1f5257] px-4 text-sm shadow-[0_1px_0_rgb(255_255_255/.18)_inset,0_8px_20px_-8px_rgb(31_82_87/.7)] transition-[height,box-shadow,filter] duration-[420ms] ease-[cubic-bezier(.2,.8,.2,1)] hover:brightness-110 hover:shadow-[0_1px_0_rgb(255_255_255/.2)_inset,0_10px_28px_-8px_rgb(47_143_135/.8)] group-data-[compact=true]/top:h-7 group-data-[compact=true]/top:rounded-lg group-data-[compact=true]/top:px-3 dark:from-[#7fc3bd] dark:to-[#4fa9a1] dark:text-[#071415]">
            <Plus aria-hidden />
            <span className="hidden sm:inline">Nuevo cliente</span>
            <span className="sr-only sm:hidden">Nuevo cliente</span>
          </Button>
          <HelpPanel />
          <CreateClientDialog
            open={newClientOpen}
            onOpenChange={setNewClientOpen}
            onClientCreated={() => {
              router.refresh()
              // Las pantallas que cargan clientes en el navegador escuchan este aviso.
              window.dispatchEvent(new Event("isgleas:clients-changed"))
            }}
          />
        </>
      }
    >
      <ShellMounted.Provider value={true}>{children}</ShellMounted.Provider>
    </AppShell>
    </ShellUserContext.Provider>
  )
}
