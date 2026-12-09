"use client"

import { useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTheme } from "next-themes"
import type { LucideIcon } from "lucide-react"
import { LogOut, Menu, Moon, Search, Sun, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { switchThemeWithTransition } from "@/lib/theme-transition"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { IsgleasLogo } from "@/components/brand/isgleas-logo"
import { IsgleasLiveMark } from "@/components/brand/isgleas-loader"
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

const EASE = "ease-[cubic-bezier(.2,.8,.2,1)]"

function MobileTabBar({
  tabs,
  activeHref,
  moreIsActive,
  onOpenMenu,
}: {
  tabs: NavItem[]
  activeHref?: string
  moreIsActive: boolean
  onOpenMenu: () => void
}) {
  // Mitad de los accesos a cada lado del iso.
  const split = Math.ceil(tabs.length / 2)
  const cols = tabs.length + 1
  const activeIndex = tabs.findIndex((tab) => tab.href === activeHref)
  const activeCol = activeIndex < 0 ? -1 : activeIndex < split ? activeIndex : activeIndex + 1

  const tabLink = (tab: NavItem) => {
    const isActive = tab.href === activeHref
    return (
      <Link
        key={tab.href}
        href={tab.href}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "group relative z-10 flex h-[60px] min-w-0 flex-col items-center justify-center gap-1 rounded-2xl text-[10.5px] font-semibold tracking-wide outline-none transition-colors duration-200",
          "focus-visible:ring-2 focus-visible:ring-[#7fc3bd]/70",
          isActive ? "text-white" : "text-[#8fa3a1] active:text-white",
        )}
      >
        <tab.icon
          className={cn(
            "size-[21px] shrink-0 transition-[transform,color,filter] duration-300",
            EASE,
            isActive ? "-translate-y-px text-[#7fc3bd] [filter:drop-shadow(0_0_6px_rgb(127_195_189/.6))]" : "group-active:scale-90",
          )}
          aria-hidden
        />
        <span className="max-w-full truncate px-0.5">{tab.name}</span>
      </Link>
    )
  }

  return (
    <nav
      aria-label="Accesos rápidos"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom)+10px)] lg:hidden"
    >
      <div
        className={cn(
          "pointer-events-auto relative mx-auto max-w-lg rounded-[24px] border border-white/[0.08] text-[#c9d6d4]",
          "bg-[#0b1d1f]/[0.94] backdrop-blur-xl backdrop-saturate-150",
          "shadow-[0_1px_0_rgb(255_255_255/.05)_inset,0_22px_50px_-18px_rgb(7_20_21/.75)]",
        )}
      >
        {/* Luz, grilla y brillos, como en el riel */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[24px]">
          <div
            className="absolute inset-0 opacity-60 [mask-image:linear-gradient(to_top,black,transparent_80%)]"
            style={{
              backgroundImage:
                "linear-gradient(rgb(127 195 189 / .07) 1px, transparent 1px), linear-gradient(90deg, rgb(127 195 189 / .07) 1px, transparent 1px)",
              backgroundSize: "20px 20px",
            }}
          />
          <div className="absolute -left-16 -top-20 size-48 rounded-full bg-[#2f8f87]/25 blur-[60px]" />
          <div className="absolute -bottom-20 -right-16 size-44 rounded-full bg-[#1f5257]/50 blur-[60px]" />
        </div>
        <span aria-hidden className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[#7fc3bd]/45 to-transparent" />

        <div className="relative grid px-1.5 py-1.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {/* Píldora del activo: se desliza entre columnas */}
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-y-1.5 left-1.5 transition-[transform,opacity] duration-500",
              EASE,
              activeCol < 0 ? "opacity-0" : "opacity-100",
            )}
            style={{
              width: `calc((100% - 12px) / ${cols})`,
              transform: `translateX(${Math.max(0, activeCol) * 100}%)`,
            }}
          >
            <span
              className="absolute inset-x-1 inset-y-0 rounded-2xl"
              style={{
                background: "linear-gradient(180deg, rgb(127 195 189 / .2), rgb(127 195 189 / .04))",
                boxShadow: "inset 0 0 0 1px rgb(127 195 189 / .2), 0 8px 24px -10px rgb(47 143 135 / .6)",
              }}
            />
            <span className="absolute left-1/2 top-0 h-[3px] w-6 -translate-x-1/2 rounded-full bg-[#7fc3bd] shadow-[0_0_12px_2px_rgb(127_195_189/.7)]" />
          </span>

          {tabs.slice(0, split).map(tabLink)}

          {/* El iso de Isgleas: abre el menú con todas las secciones */}
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Abrir menú con todas las secciones"
            className="group relative z-10 flex h-[60px] flex-col items-center justify-end gap-1 pb-[7px] text-[10.5px] font-semibold tracking-wide text-[#8fa3a1] outline-none"
          >
            <span
              className={cn(
                "absolute -top-5 grid size-[52px] place-items-center rounded-[18px] border transition-[transform,box-shadow,border-color] duration-300",
                EASE,
                "bg-[linear-gradient(160deg,#16393c,#0b1d1f_70%)] shadow-[0_14px_30px_-10px_rgb(7_20_21/.9),0_0_0_5px_rgb(11_29_31/.94)]",
                "group-active:scale-95 group-focus-visible:ring-2 group-focus-visible:ring-[#7fc3bd]/70",
                moreIsActive
                  ? "border-[#7fc3bd]/60 shadow-[0_14px_30px_-10px_rgb(7_20_21/.9),0_0_0_5px_rgb(11_29_31/.94),0_0_22px_-2px_rgb(127_195_189/.55)]"
                  : "border-[#7fc3bd]/25",
              )}
            >
              <IsgleasLiveMark className="size-7" />
            </span>
            <span className={cn(moreIsActive && "text-white")}>Menú</span>
          </button>

          {tabs.slice(split).map(tabLink)}
        </div>
      </div>
    </nav>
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
  // Barra de escritorio abajo a la derecha: abierta o cerrada (se recuerda).
  const [dockOpen, setDockOpen] = useState(true)
  useEffect(() => { if (localStorage.getItem("isg-dock") === "closed") setDockOpen(false) }, [])
  const setDock = (open: boolean) => { setDockOpen(open); localStorage.setItem("isg-dock", open ? "open" : "closed") }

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
          data-docked={dockOpen ? "open" : "closed"}
          className="group/top isg-dock sticky top-0 z-40 pt-2 lg:pt-3"
        >
          {/* Escritorio: la barra vive abajo a la derecha y se puede cerrar. */}
          <button
            type="button"
            onClick={() => setDock(true)}
            className="isg-dock__fab"
            aria-label="Abrir barra de búsqueda y acciones"
            title="Buscar y acciones (Ctrl K)"
          >
            <Search className="size-5" />
          </button>
          <div className="isg-dock__body mx-auto w-full max-w-[1400px] px-3 sm:px-6 lg:px-10">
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
              <button
                type="button"
                onClick={() => setDock(false)}
                className="isg-dock__close"
                aria-label="Cerrar barra"
                title="Cerrar barra"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>
          {pageActionsId && (
            <div id={pageActionsId} className="flex items-center gap-3 px-2 pt-2 empty:hidden" />
          )}
          </div>
        </div>

        <main className="pb-28 pt-5 sm:pt-6 lg:pb-12">
          {/* key={pathname}: al cambiar de ruta el bloque se remonta y vuelve a
              entrar con la animación, en vez de aparecer de golpe. */}
          <div key={pathname} className="page-enter mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10">
            {children}
          </div>
        </main>
      </div>

      {/* Barra inferior en celular: cápsula oscura flotante, del mismo material que el riel
          de escritorio. El iso de Isgleas, al centro, abre el menú completo. */}
      <MobileTabBar tabs={mobileTabs} activeHref={activeHref} moreIsActive={moreIsActive} onOpenMenu={() => setMenuOpen(true)} />
    </div>
  )
}
