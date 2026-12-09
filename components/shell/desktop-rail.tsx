"use client"

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import Link from "next/link"
import { useTheme } from "next-themes"
import { LogOut, Moon, Pin, PinOff, Sun } from "lucide-react"
import { DteSignature } from "@/components/brand/dte-signature"
import { cn } from "@/lib/utils"
import { switchThemeWithTransition } from "@/lib/theme-transition"
import { IsgleasLogo } from "@/components/brand/isgleas-logo"
import { IsgleasLiveMark } from "@/components/brand/isgleas-loader"
import type { NavGroup } from "@/components/shell/app-shell"

const PIN_KEY = "shell:rail-fijo"
const OPEN_DELAY = 140 // evita que se abra al cruzar el mouse de pasada
const CLOSE_DELAY = 260 // da margen para volver sin que se cierre
const EASE = "ease-[cubic-bezier(.2,.8,.2,1)]"

/** Capas del desenfoque progresivo: cada una cubre una franja que se superpone con la siguiente. */
const VEIL_LAYERS = [
  { blur: 1, mask: "linear-gradient(to right, black 0%, black 40%, transparent 62%)" },
  { blur: 2, mask: "linear-gradient(to right, black 0%, black 32%, transparent 52%)" },
  { blur: 4, mask: "linear-gradient(to right, black 0%, black 24%, transparent 42%)" },
  { blur: 8, mask: "linear-gradient(to right, black 0%, black 16%, transparent 32%)" },
]

/** El velo entra con arranque lento (sin el golpe inicial de un ease-out) y sale más rápido. */
const VEIL_IN = "backdrop-filter 900ms cubic-bezier(.5,0,.3,1), -webkit-backdrop-filter 900ms cubic-bezier(.5,0,.3,1)"
const VEIL_OUT = "backdrop-filter 450ms cubic-bezier(.4,0,.2,1), -webkit-backdrop-filter 450ms cubic-bezier(.4,0,.2,1)"

/** Ancho que reserva el contenido: riel cerrado (72 + 16 de margen) o fijo abierto (256 + 24). */
const RAIL_CLOSED = "88px"
const RAIL_PINNED = "280px"

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")
}

interface DesktopRailProps {
  groups: NavGroup[]
  activeHref?: string
  userName: string
  userRole: string
  onSignOut: () => void
}

/**
 * Riel lateral de escritorio. Cerrado muestra solo íconos; se expande al pasar el mouse
 * (o al navegar con teclado) y se puede fijar abierto. Una píldora de luz sigue al ítem
 * bajo el cursor.
 */
export function DesktopRail({ groups, activeHref, userName, userRole, onSignOut }: DesktopRailProps) {
  const [pinned, setPinned] = useState(false)
  const [hovered, setHovered] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>()
  const expanded = pinned || hovered
  const asideRef = useRef<HTMLElement>(null)

  useEffect(() => {
    setPinned(localStorage.getItem(PIN_KEY) === "1")
  }, [])

  useEffect(() => {
    document.documentElement.style.setProperty("--rail-pinned", pinned ? RAIL_PINNED : RAIL_CLOSED)
  }, [pinned])

  const schedule = (open: boolean) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setHovered(open), open ? OPEN_DELAY : CLOSE_DELAY)
  }

  const togglePin = () => {
    const next = !pinned
    setPinned(next)
    localStorage.setItem(PIN_KEY, next ? "1" : "0")
    if (!next) setHovered(false)
  }

  // Píldora de luz que se desliza al ítem bajo el cursor
  const navRef = useRef<HTMLDivElement>(null)
  const [glow, setGlow] = useState<{ top: number; height: number; visible: boolean }>({ top: 0, height: 0, visible: false })
  const moveGlow = useCallback((el: HTMLElement | null) => {
    if (!el || !navRef.current) return setGlow((g) => ({ ...g, visible: false }))
    const parent = navRef.current.getBoundingClientRect()
    const rect = el.getBoundingClientRect()
    setGlow({ top: rect.top - parent.top + navRef.current.scrollTop, height: rect.height, visible: true })
  }, [])

  // Indicador del ítem activo
  const [activeTop, setActiveTop] = useState<number | null>(null)
  useLayoutEffect(() => {
    const el = navRef.current?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!el || !navRef.current) return setActiveTop(null)
    const parent = navRef.current.getBoundingClientRect()
    setActiveTop(el.getBoundingClientRect().top - parent.top + navRef.current.scrollTop)
  }, [activeHref])

  const { resolvedTheme, setTheme } = useTheme()
  const isDark = resolvedTheme === "dark"

  const label = cn(
    "whitespace-nowrap transition-[opacity,transform] duration-300",
    EASE,
    expanded ? "translate-x-0 opacity-100 delay-75" : "-translate-x-2 opacity-0",
  )

  const veilOn = hovered && !pinned

  return (
    <>
    {/* Velo de vidrio detrás del riel abierto: desenfoque progresivo en capas que se
        encadenan (más fuerte junto al riel, nada a la derecha), sin borde visible. */}
    <div
      aria-hidden
      className={cn(
        "pointer-events-none fixed inset-0 z-[45] hidden transition-opacity lg:block",
        veilOn ? "duration-[900ms] ease-[cubic-bezier(.5,0,.3,1)]" : "duration-[450ms] ease-[cubic-bezier(.4,0,.2,1)]",
        veilOn ? "opacity-100" : "opacity-0",
      )}
    >
      {VEIL_LAYERS.map((layer) => (
        <div
          key={layer.blur}
          className="absolute inset-0"
          style={{
            // Se anima el radio del desenfoque (0 → n): la opacidad del padre sola no
            // suaviza backdrop-filter y el blur entraba de golpe.
            backdropFilter: `blur(${veilOn ? layer.blur : 0}px)`,
            WebkitBackdropFilter: `blur(${veilOn ? layer.blur : 0}px)`,
            transition: veilOn ? VEIL_IN : VEIL_OUT,
            maskImage: layer.mask,
            WebkitMaskImage: layer.mask,
          }}
        />
      ))}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(11_29_31/.28),rgb(11_29_31/.1)_30%,transparent_60%)]" />
    </div>
    <aside
      ref={asideRef}
      aria-label="Menú principal"
      onMouseEnter={() => schedule(true)}
      onMouseLeave={() => {
        schedule(false)
        setGlow((g) => ({ ...g, visible: false }))
        // Un clic deja el foco en el enlace: se lo sacamos para que no mantenga el riel abierto.
        const focused = document.activeElement as HTMLElement | null
        if (focused && !focused.matches(":focus-visible") && asideRef.current?.contains(focused)) focused.blur()
      }}
      // Solo el foco de teclado abre el riel; el foco que deja un clic no.
      onFocus={(event) => {
        if ((event.target as HTMLElement).matches(":focus-visible")) schedule(true)
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) schedule(false)
      }}
      className={cn(
        "isg-rail fixed inset-y-3 left-3 z-50 hidden flex-col overflow-clip rounded-[22px] border border-white/[0.08] text-[#c9d6d4] lg:flex",
        "bg-[#0b1d1f] shadow-[0_24px_60px_-20px_rgb(7_20_21/0.55)]",
        "transition-[width,box-shadow] duration-[420ms]",
        EASE,
        expanded ? "w-64" : "w-[72px]",
        hovered && !pinned && "shadow-[0_30px_80px_-20px_rgb(7_20_21/0.7)]",
      )}
    >
      {/* Luz y grilla */}
      <div
        aria-hidden
        className="isg-rail__grid pointer-events-none absolute inset-0 opacity-50 [mask-image:linear-gradient(to_bottom,black,transparent_45%)]"
        style={{
          backgroundImage:
            "linear-gradient(rgb(127 195 189 / .07) 1px, transparent 1px), linear-gradient(90deg, rgb(127 195 189 / .07) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />
      <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 size-64 rounded-full bg-[#2f8f87]/30 blur-[80px]" />
      <div aria-hidden className="isg-rail__glow2 pointer-events-none absolute -bottom-24 -right-20 size-56 rounded-full bg-[#1f5257]/50 blur-[70px]" />
      <div aria-hidden className="pointer-events-none absolute inset-y-6 right-0 w-px bg-gradient-to-b from-transparent via-[#7fc3bd]/30 to-transparent" />

      {/* Logo y pin */}
      <div className="relative flex h-[72px] shrink-0 items-center px-[18px]">
        <Link href="/admin" aria-label="Isgleas Seguros, ir al inicio" className="group relative block h-9 w-[204px] outline-none">
          {/* El ícono queda fijo, igual abierto o cerrado; solo aparece el nombre al lado */}
          <IsgleasLiveMark tone={isDark ? "oscuro" : "claro"} className="absolute left-0 top-0 size-9" />
          <IsgleasLogo
            tone={isDark ? "oscuro" : "claro"}
            hideSymbol
            className={cn(
              "absolute left-0 top-[-4.5px] w-[144px] transition-[opacity,transform,filter] duration-300",
              EASE,
              expanded ? "translate-x-0 opacity-100 blur-0 delay-75" : "-translate-x-2 opacity-0 blur-[2px]",
            )}
          />
        </Link>
        <button
          type="button"
          onClick={togglePin}
          aria-pressed={pinned}
          aria-label={pinned ? "Soltar el menú" : "Fijar el menú abierto"}
          title={pinned ? "Soltar el menú" : "Fijar el menú abierto"}
          tabIndex={expanded ? 0 : -1}
          className={cn(
            "isg-rail__pin absolute right-3 grid size-8 place-items-center rounded-lg border transition-all duration-300 outline-none focus-visible:ring-2 focus-visible:ring-[#7fc3bd]",
            EASE,
            expanded ? "scale-100 opacity-100 delay-100" : "pointer-events-none scale-75 opacity-0",
            pinned
              ? "border-[#7fc3bd]/40 bg-[#7fc3bd]/15 text-[#7fc3bd]"
              : "border-white/10 text-[#9fb1ae] hover:border-white/20 hover:bg-white/[0.06] hover:text-white",
          )}
        >
          {pinned ? <PinOff className="size-4" aria-hidden /> : <Pin className="size-4" aria-hidden />}
        </button>
      </div>

      <div className="isg-rail__sep isg-rail__sep--top mx-4 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

      {/* Navegación */}
      <nav
        data-tour="nav"
        aria-label="Secciones"
        ref={navRef}
        onMouseLeave={() => moveGlow(null)}
        className="relative flex-1 space-y-6 overflow-y-auto overflow-x-hidden px-3 py-5 [scrollbar-width:none]"
      >
        {/* Píldora de hover */}
        <span
          aria-hidden
          className={cn(
            "isg-rail__pill pointer-events-none absolute inset-x-3 rounded-xl bg-white/[0.06] ring-1 ring-inset ring-white/[0.06] transition-[transform,height,opacity] duration-300",
            EASE,
            glow.visible ? "opacity-100" : "opacity-0",
          )}
          style={{ transform: `translateY(${glow.top}px)`, height: glow.height, top: 0 }}
        />
        {/* Indicador activo */}
        {activeTop !== null && (
          <span
            aria-hidden
            className={cn("isg-rail__active pointer-events-none absolute inset-x-3 h-11 rounded-xl transition-transform duration-500", EASE)}
            style={{
              transform: `translateY(${activeTop}px)`,
              top: 0,
              background: "linear-gradient(90deg, rgb(127 195 189 / .22), rgb(127 195 189 / .06))",
              boxShadow: "inset 0 0 0 1px rgb(127 195 189 / .22), 0 8px 24px -10px rgb(47 143 135 / .6)",
            }}
          >
            <span className="absolute inset-y-2.5 left-0 w-[3px] rounded-full bg-[#7fc3bd] shadow-[0_0_12px_2px_rgb(127_195_189/.7)]" />
          </span>
        )}

        {groups.map((group, index) => (
          <div key={group.label ?? index} className="relative space-y-1">
            {group.label && (
              <div className="relative h-5 px-3">
                <p className={cn("eyebrow absolute inset-x-3 top-0 !text-[#6f8583]", label)}>{group.label}</p>
                <span
                  aria-hidden
                  className={cn(
                    "isg-rail__dash absolute left-[14px] top-2 h-px w-5 bg-white/15 transition-opacity duration-200",
                    expanded ? "opacity-0" : "opacity-100",
                  )}
                />
              </div>
            )}
            {group.items.map((item) => {
              const isActive = item.href === activeHref
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  aria-label={expanded ? undefined : item.name}
                  onMouseEnter={(event) => moveGlow(event.currentTarget)}
                  onFocus={(event) => moveGlow(event.currentTarget)}
                  className={cn(
                    "isg-rail__link group relative flex h-11 items-center gap-3.5 rounded-xl px-[14px] text-[15px] font-medium outline-none transition-colors duration-200",
                    "focus-visible:ring-2 focus-visible:ring-[#7fc3bd]/70",
                    isActive ? "text-white" : "text-[#a9bab8] hover:text-white",
                  )}
                >
                  <item.icon
                    className={cn(
                      "size-[18px] shrink-0 transition-[transform,color,filter] duration-300",
                      EASE,
                      isActive
                        ? "text-[#7fc3bd] [filter:drop-shadow(0_0_6px_rgb(127_195_189/.6))]"
                        : "group-hover:scale-110 group-hover:text-[#dcedea]",
                    )}
                    aria-hidden
                  />
                  <span className={label}>{item.name}</span>
                </Link>
              )
            })}
          </div>
        ))}
      </nav>

      {/* Pie: usuario, tema y salida */}
      <div className="relative space-y-1 p-3">
        <div className="isg-rail__sep mx-1 mb-2 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
        <div className="flex h-12 items-center gap-3 rounded-xl px-[10px]">
          <span className="relative grid size-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#4fa9a1] to-[#1f5257] font-mono text-[11px] font-semibold text-white ring-2 ring-[#7fc3bd]/25">
            {initials(userName) || "·"}
            <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full isg-rail__online border-2 border-[#0b1d1f] bg-[#8fd3a6]" />
          </span>
          <div className={cn("min-w-0", label)}>
            <p className="isg-rail__user truncate text-sm font-semibold capitalize text-white">{userName}</p>
            <p className="truncate text-xs text-[#6f8583]">{userRole}</p>
          </div>
        </div>
        {[
          {
            key: "tema",
            text: isDark ? "Modo claro" : "Modo oscuro",
            icon: isDark ? Sun : Moon,
            onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
              const rect = event.currentTarget.querySelector("svg")?.getBoundingClientRect()
              switchThemeWithTransition(
                isDark ? "light" : "dark",
                setTheme,
                rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : undefined,
              )
            },
          },
          { key: "salir", text: "Cerrar sesión", icon: LogOut, onClick: () => onSignOut() },
        ].map(({ key, text, icon: Icon, onClick }) => (
          <button
            key={key}
            type="button"
            onClick={onClick}
            aria-label={expanded ? undefined : text}
            className={cn(
              "isg-rail__btn group flex h-10 w-full items-center gap-3.5 rounded-xl px-[14px] text-sm text-[#a9bab8] outline-none transition-colors duration-200",
              "hover:bg-white/[0.06] hover:text-white focus-visible:ring-2 focus-visible:ring-[#7fc3bd]/70",
              key === "salir" && "hover:bg-[#f4a59d]/10 hover:text-[#f4a59d]",
            )}
          >
            <Icon
              key={key === "tema" ? text : key}
              className={cn(
                key === "tema" && "isg-theme-icon",
                "size-[18px] shrink-0 transition-transform duration-300",
                EASE,
                key === "tema" ? "group-hover:-rotate-12" : "group-hover:translate-x-0.5",
              )}
              aria-hidden
            />
            <span className={label}>{text}</span>
          </button>
        ))}
        <div className="isg-rail__sep mx-1 mt-2 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
        <div className="isg-rail__dte"><DteSignature labelClassName={label} color={isDark ? undefined : "#2F6F73"} /></div>
      </div>
    </aside>
    </>
  )
}
