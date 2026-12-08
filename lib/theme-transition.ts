/**
 * Cambia el tema con una transición circular que nace en el punto del clic
 * (View Transitions API). Sin soporte o con movimiento reducido, cambia directo.
 */
export function switchThemeWithTransition(
  next: "light" | "dark",
  setTheme: (theme: string) => void,
  origin?: { x: number; y: number },
) {
  const root = document.documentElement
  const apply = () => {
    // Aplicamos la clase en el momento para que la captura "nueva" ya tenga el tema;
    // next-themes después guarda la preferencia.
    root.classList.remove("light", "dark")
    root.classList.add(next)
    root.style.colorScheme = next
    setTheme(next)
  }

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } }
  if (!doc.startViewTransition || reduce) return apply()

  const x = origin?.x ?? 40
  const y = origin?.y ?? window.innerHeight - 40
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))

  root.dataset.themeTransition = ""
  const transition = doc.startViewTransition(apply)
  transition.ready.then(() => {
    const animation = root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 700, easing: "cubic-bezier(.65, 0, .35, 1)", pseudoElement: "::view-transition-new(root)" },
    )
    animation.finished.finally(() => delete root.dataset.themeTransition)
  })
}
