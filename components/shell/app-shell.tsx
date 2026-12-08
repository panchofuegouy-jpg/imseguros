"use client"

import { useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTheme } from "next-themes"
import type { LucideIcon } from "lucide-react"
import { LogOut, Menu, Moon, MoreHorizontal, Sun } from "lucide-react"
import { cn } from "@/lib/utils"
import { switchThemeWithTransition } from "@/lib/theme-transition"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { IsgleasLogo } from "@/components/brand/isgleas-logo"
import { DesktopRail } from "@/components/shell/desktop-rail"

export interface NavItem {
  name: string
  href: string
  icon: LucideIcon
}

export interface NavGroup {
  label?: string
  items: NavItem[]
}

interface AppShellProps {
  children: ReactNode
  groups: NavGroup[]
  /** Hasta 4 accesos para la barra inferior del celular; el resto va en «Más». */
  mobileTabs: NavItem[]
  userName: string
  userRole: string
  onSignOut: () => void
  /** Contenido de la barra superior (buscador, botones). */
  topbar?: ReactNode
  /** id del contenedor donde las páginas montan sus propias acciones con un portal. */
  pageActionsId?: string
}

/** El item activo es el de href más largo que coincida con la ruta actual. */
function useActiveHref(items: NavItem[]) {
  const pathname = usePathname()
  const matches = items.filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
  return matches.sort((a, b) => b.href.length - a.href.length)[0]?.href
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")
}

function SidebarNav({
  groups,
  activeHref,
  onNavigate,
}: {
  groups: NavGroup[]
  activeHref?: string
  onNavigate?: () => void
}) {
  return (
    <nav data-tour="nav" aria-label="Secciones" className="flex-1 space-y-7 overflow-y-auto px-3 py-6">
      {groups.map((group, index) => (
        <div key={group.label ?? index} className="space-y-1">
          {group.label && <p className="eyebrow px-3 pb-2 !text-sidebar-foreground/70">{group.label}</p>}
          {group.items.map((item) => {
            const isActive = item.href === activeHref
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative flex h-12 items-center gap-3 rounded-xl px-3 text-base font-medium transition-colors duration-150",
                  isActive
                    ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                )}
              >
                <item.icon className={cn("size-5 shrink-0", isActive ? "text-sidebar-primary" : "opacity-80")} aria-hidden />
                <span className="truncate">{item.name}</span>
              </Link>
            )
          })}
        </div>
      ))}
    </nav>
  )
}

function SidebarFooter({ userName, userRole, onSignOut }: { userName: string; userRole: string; onSignOut: () => void }) {
  const { resolvedTheme, setTheme } = useTheme()
  const isDark = resolvedTheme === "dark"
  return (
    <div className="space-y-2 border-t border-sidebar-border p-3">
      <div className="flex items-center gap-3 px-2 py-2">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary font-mono text-sm font-medium text-secondary-foreground">
          {initials(userName) || "·"}
        </span>
        <div className="min-w-0">
          <p className="truncate text-base font-semibold capitalize text-sidebar-accent-foreground">{userName}</p>
          <p className="truncate text-xs text-sidebar-foreground/70">{userRole}</p>
        </div>
      </div>
      <button type="button" onClick={(event) => {
          const rect = event.currentTarget.querySelector("svg")?.getBoundingClientRect()
          switchThemeWithTransition(isDark ? "light" : "dark", setTheme, rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : undefined)
        }} className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-base text-sidebar-foreground transition-colors hover:bg-sidebar-accent/60">
        {isDark ? <Sun className="size-5" aria-hidden /> : <Moon className="size-5" aria-hidden />}
        {isDark ? "Modo claro" : "Modo oscuro"}
      </button>
      <button type="button" onClick={onSignOut} className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-base text-sidebar-foreground transition-colors hover:bg-sidebar-accent/60">
        <LogOut className="size-5" aria-hidden />
        Cerrar sesión
      </button>
    </div>
  )
}

function Logo() {
  return (
    <div className="flex h-20 shrink-0 items-center border-b border-sidebar-border px-6">
      <IsgleasLogo tone="claro" className="w-40 dark:hidden" />
      <IsgleasLogo tone="oscuro" className="hidden w-40 dark:block" />
    </div>
  )
}

export function AppShell({
  children,
  groups,
  mobileTabs,
  userName,
  userRole,
  onSignOut,
  topbar,
  pageActionsId,
}: AppShellProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [compact, setCompact] = useState(false)

  // Al bajar, la barra superior se achica a la mitad; vuelve al tope.
  useEffect(() => {
    let frame = 0
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setCompact((prev) => (prev ? window.scrollY > 8 : window.scrollY > 32)))
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", onScroll)
    }
  }, [])
  const pathname = usePathname()
  const allItems = groups.flatMap((group) => group.items)
  const activeHref = useActiveHref(allItems)
  const moreIsActive = !!activeHref && !mobileTabs.some((tab) => tab.href === activeHref)

  return (
    <div className="min-h-screen bg-background">
      {/* Menú lateral en celular */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-72 gap-0 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground sm:max-w-72"
        >
          <SheetHeader className="p-0">
            <SheetTitle className="sr-only">Menú</SheetTitle>
            <Logo />
          </SheetHeader>
          <SidebarNav groups={groups} activeHref={activeHref} onNavigate={() => setMenuOpen(false)} />
          <SidebarFooter userName={userName} userRole={userRole} onSignOut={onSignOut} />
        </SheetContent>
      </Sheet>

      {/* Menú lateral en escritorio: riel que se expande al pasar el mouse y se puede fijar */}
      <DesktopRail groups={groups} activeHref={activeHref} userName={userName} userRole={userRole} onSignOut={onSignOut} />

      <div className="transition-[padding] duration-[420ms] ease-[cubic-bezier(.2,.8,.2,1)] lg:pl-[calc(var(--rail-pinned,88px))]">
        {/* Barra superior: cápsula de vidrio flotante que se achica a la mitad al bajar */}
        <div
          data-compact={compact}
          className="group/top sticky top-0 z-40 px-3 pt-2 sm:px-4 lg:px-8 lg:pt-3"
        >
          <div
            className={cn(
              "relative isolate overflow-clip rounded-2xl border border-border/70 bg-card/70 backdrop-blur-xl backdrop-saturate-150",
              "shadow-[0_1px_0_rgb(255_255_255/.5)_inset,0_10px_30px_-18px_rgb(20_34_36/.35)] dark:border-white/[0.08] dark:bg-[#0f2325]/70 dark:shadow-[0_1px_0_rgb(255_255_255/.04)_inset,0_14px_36px_-18px_rgb(0_0_0/.7)]",
              "transition-[border-radius,box-shadow] duration-[420ms] ease-[cubic-bezier(.2,.8,.2,1)] group-data-[compact=true]/top:rounded-xl",
            )}
          >
            {/* Línea de luz arriba y brillo que sigue al buscador */}
            <span aria-hidden className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#2f8f87]/50 to-transparent dark:via-[#7fc3bd]/50" />
            <span aria-hidden className="pointer-events-none absolute -left-10 -top-16 -z-10 h-32 w-72 rounded-full bg-[#7fc3bd]/20 blur-3xl" />
            <div
              className={cn(
                "flex items-center gap-3 px-3 sm:gap-3 sm:px-4",
                "h-16 transition-[height] duration-[420ms] ease-[cubic-bezier(.2,.8,.2,1)] sm:h-[4.5rem]",
                "group-data-[compact=true]/top:h-9 sm:group-data-[compact=true]/top:h-9",
              )}
            >
              <button
                type="button"
                className="-ml-1 grid size-10 place-items-center rounded-full text-foreground transition-[width,height] hover:bg-muted group-data-[compact=true]/top:size-7 lg:hidden"
                onClick={() => setMenuOpen(true)}
                aria-label="Abrir menú"
              >
                <Menu className="size-5" />
              </button>
              {topbar}
            </div>
          </div>
          {pageActionsId && (
            <div id={pageActionsId} className="flex items-center gap-3 px-2 pt-2 empty:hidden" />
          )}
        </div>

        <main className="pb-28 pt-5 sm:pt-6 lg:pb-12">
          {/* key={pathname}: al cambiar de ruta el bloque se remonta y vuelve a
              entrar con la animación, en vez de aparecer de golpe. */}
          <div key={pathname} className="page-enter mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10">
            {children}
          </div>
        </main>
      </div>

      {/* Barra inferior en celular: las secciones de todos los días a un toque */}
      <nav
        aria-label="Accesos rápidos"
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <div
          className="mx-auto grid max-w-lg"
          style={{ gridTemplateColumns: `repeat(${mobileTabs.length + 1}, minmax(0, 1fr))` }}
        >
          {mobileTabs.map((tab) => {
            const isActive = tab.href === activeHref
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors",
                  isActive ? "text-primary" : "text-muted-foreground",
                )}
              >
                <tab.icon className="size-6" aria-hidden />
                <span className="truncate">{tab.name}</span>
              </Link>
            )
          })}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className={cn(
              "flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold",
              moreIsActive ? "text-primary" : "text-muted-foreground",
            )}
          >
            <MoreHorizontal className="size-6" aria-hidden />
            Más
          </button>
        </div>
      </nav>
    </div>
  )
}
