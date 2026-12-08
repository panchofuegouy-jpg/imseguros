"use client"

import React from "react"
import { AuthFrame } from "@/components/brand/auth-frame"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { signIn, signInWithMagicLink } from "@/lib/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { ArrowRight, CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail, TriangleAlert } from "lucide-react"
import { cn } from "@/lib/utils"

const EASE_OUT = [0.22, 1, 0.36, 1] as const
type Mode = "password" | "magic-link"

const MODES: { value: Mode; label: string }[] = [
  { value: "password", label: "Contraseña" },
  { value: "magic-link", label: "Sin contraseña" },
]

/** Campo con ícono a la izquierda y, opcionalmente, una acción a la derecha. */
function Field({
  id,
  label,
  icon: Icon,
  action,
  ...props
}: React.ComponentProps<typeof Input> & {
  id: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  action?: React.ReactNode
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="group/field relative">
        <Icon className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-[#8a918e] transition-colors duration-150 group-focus-within/field:text-ring" />
        <Input id={id} className={cn("pl-11", action && "pr-12")} {...props} />
        {action && <div className="absolute right-1 top-1/2 -translate-y-1/2">{action}</div>}
      </div>
    </div>
  )
}

/** Aviso de error o de éxito que entra con un fundido corto. */
function Notice({ tone, children }: { tone: "error" | "ok"; children: React.ReactNode }) {
  const Icon = tone === "error" ? TriangleAlert : CheckCircle2
  return (
    <motion.div
      role={tone === "error" ? "alert" : "status"}
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.1 } }}
      transition={{ duration: 0.22, ease: EASE_OUT }}
      className={cn(
        "flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm",
        tone === "error"
          ? "border-[#f0c9c2] bg-[#fbedea] text-[#8c1d17]"
          : "border-[#c5e3cf] bg-[#eaf5ee] text-[#1f6b3d]",
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </motion.div>
  )
}

/** Los errores de Supabase llegan en inglés y en lenguaje técnico. */
function friendlyAuthError(message: string) {
  const text = message.toLowerCase()
  if (text.includes("invalid login credentials")) return "El email o la contraseña no coinciden. Revisalos y probá de nuevo."
  if (text.includes("email not confirmed")) return "Todavía no confirmaste tu email. Buscá el correo de bienvenida."
  if (text.includes("rate limit") || text.includes("too many")) return "Hubo demasiados intentos. Esperá un minuto y probá otra vez."
  if (text.includes("network") || text.includes("fetch")) return "No hay conexión. Revisá internet y probá de nuevo."
  return message
}

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [magicLinkLoading, setMagicLinkLoading] = useState(false)
  const [error, setError] = useState("")
  const [successMessage, setSuccessMessage] = useState("")
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    setSuccessMessage("")

    console.log("Attempting sign in...");
    const { data, error } = await signIn(email, password);
    console.log("signIn function returned:", { data, error });

    if (error) {
      setError(friendlyAuthError(error.message));
      setLoading(false);
      return;
    }

    // Redirect based on user role - let middleware handle the role-based routing
    if (data.user && data.profile) {
      console.log("User data after signIn:", data.user);
      console.log("User profile after signIn:", data.profile);

      if (data.profile.role === "admin") {
        console.log("Login successful, redirecting to /admin");
        router.push("/admin");
      } else if (data.profile.role === "client") {
        console.log("Login successful, redirecting to /dashboard");
        router.push("/dashboard");
      } else {
        // Fallback for unknown roles or if profile.role is missing
        console.log("Login successful, but unknown role. Redirecting to / (home)");
        router.push("/");
      }
    } else {
      // This case should ideally not be reached if signIn returns user and profile
      console.log("Login successful, but no user or profile data. Redirecting to / (home)");
      router.push("/");
    }
    setLoading(false); // Ensure loading is set to false after redirection attempt
  }

  const handleMagicLinkLogin = async (e: React.FormEvent) => {
    e.preventDefault() // Prevent form submission if wrapped in form
    if (!email) {
      setError("Escribí tu email para recibir el enlace.")
      return
    }

    setMagicLinkLoading(true)
    setError("")
    setSuccessMessage("")

    const { error } = await signInWithMagicLink(email)

    if (error) {
      setError(friendlyAuthError(error.message))
    } else {
      setSuccessMessage("Listo. Revisá tu correo y tocá el enlace para entrar.")
    }
    setMagicLinkLoading(false)
  }

  const clearMessages = () => {
    setError("")
    setSuccessMessage("")
  }

  const reduce = useReducedMotion()
  const [mode, setMode] = useState<Mode>("password")
  const [showPassword, setShowPassword] = useState(false)

  const switchMode = (next: Mode) => {
    if (next === mode) return
    setMode(next)
    clearMessages()
  }

  // Entrada escalonada corta: 40 ms entre bloques, ~300 ms en total.
  const stagger = {
    hidden: {},
    show: { transition: { staggerChildren: reduce ? 0 : 0.04, delayChildren: reduce ? 0 : 0.1 } },
  }
  const item = {
    hidden: reduce ? { opacity: 1 } : { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0, transition: { duration: reduce ? 0 : 0.45, ease: EASE_OUT } },
  }

  return (
    <AuthFrame>
      <Card className="w-full max-w-md">
        <motion.div variants={stagger} initial="hidden" animate="show" className="flex flex-col gap-6">
          <CardHeader>
            <motion.p variants={item} className="brand-mono text-xs font-medium uppercase tracking-[0.08em] text-ring">
              Acceso seguro
            </motion.p>
            <motion.div variants={item}>
              <CardTitle>Ingresar</CardTitle>
            </motion.div>
            <motion.div variants={item}>
              <CardDescription>
                {mode === "password"
                  ? "Entrá con tu email y tu contraseña."
                  : "Te mandamos un enlace al correo y entrás sin contraseña."}
              </CardDescription>
            </motion.div>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Selector de modo: el indicador se desliza entre las dos opciones */}
            <motion.div
              variants={item}
              role="tablist"
              aria-label="Forma de ingreso"
              className="relative grid h-11 grid-cols-2 rounded-xl bg-muted p-1"
            >
              {MODES.map((m) => {
                const active = mode === m.value
                return (
                  <button
                    key={m.value}
                    type="button"
                    role="tab"
                    id={`tab-${m.value}`}
                    aria-selected={active}
                    aria-controls={`panel-${m.value}`}
                    onClick={() => switchMode(m.value)}
                    className={cn(
                      "relative z-10 rounded-[10px] text-[15px] font-medium outline-none transition-colors duration-150 focus-visible:ring-[3px] focus-visible:ring-ring/40",
                      active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="auth-mode-pill"
                        className="absolute inset-0 -z-10 rounded-[10px] bg-card shadow-[0_1px_2px_#1422241a,0_4px_12px_-4px_#1f525733]"
                        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 40 }}
                      />
                    )}
                    {m.label}
                  </button>
                )
              })}
            </motion.div>

            <motion.div variants={item}>
              <AnimatePresence mode="wait" initial={false}>
                {mode === "password" ? (
                  <motion.form
                    key="password"
                    id="panel-password"
                    role="tabpanel"
                    aria-labelledby="tab-password"
                    onSubmit={handleSubmit}
                    className="space-y-4"
                    initial={reduce ? false : { opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0, transition: { duration: 0.28, ease: EASE_OUT } }}
                    exit={reduce ? undefined : { opacity: 0, x: -8, transition: { duration: 0.12 } }}
                  >
                    <Field
                      id="email-password"
                      label="Email"
                      icon={Mail}
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="tu@email.com"
                      autoComplete="email"
                    />
                    <div className="space-y-2">
                      <Field
                        id="password"
                        label="Contraseña"
                        icon={Lock}
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        placeholder="Tu contraseña"
                        autoComplete="current-password"
                        action={
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                            aria-pressed={showPassword}
                            className="grid size-10 place-items-center rounded-[10px] text-muted-foreground outline-none transition-colors duration-150 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40"
                          >
                            {showPassword ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
                          </button>
                        }
                      />
                      <div className="flex justify-end">
                        <Link
                          href="/forgot-password"
                          className="rounded-md text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/40"
                        >
                          ¿Olvidaste tu contraseña?
                        </Link>
                      </div>
                    </div>
                    <AnimatePresence>{error && <Notice tone="error">{error}</Notice>}</AnimatePresence>
                    <Button type="submit" size="lg" className="group h-12 w-full text-base font-semibold" disabled={loading}>
                      {loading ? (
                        <>
                          <Loader2 className="animate-spin" />
                          Ingresando…
                        </>
                      ) : (
                        <>
                          Ingresar
                          <ArrowRight className="transition-transform duration-200 ease-out group-hover:translate-x-1" />
                        </>
                      )}
                    </Button>
                  </motion.form>
                ) : (
                  <motion.form
                    key="magic-link"
                    id="panel-magic-link"
                    role="tabpanel"
                    aria-labelledby="tab-magic-link"
                    onSubmit={handleMagicLinkLogin}
                    className="space-y-4"
                    initial={reduce ? false : { opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0, transition: { duration: 0.28, ease: EASE_OUT } }}
                    exit={reduce ? undefined : { opacity: 0, x: 8, transition: { duration: 0.12 } }}
                  >
                    <Field
                      id="email-magic"
                      label="Email"
                      icon={Mail}
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="tu@email.com"
                      autoComplete="email"
                    />
                    <AnimatePresence mode="popLayout">
                      {error && <Notice key="err" tone="error">{error}</Notice>}
                      {successMessage && <Notice key="ok" tone="ok">{successMessage}</Notice>}
                    </AnimatePresence>
                    <Button type="submit" size="lg" className="group h-12 w-full text-base font-semibold" disabled={magicLinkLoading}>
                      {magicLinkLoading ? (
                        <>
                          <Loader2 className="animate-spin" />
                          Enviando…
                        </>
                      ) : (
                        <>
                          Enviarme el enlace
                          <ArrowRight className="transition-transform duration-200 ease-out group-hover:translate-x-1" />
                        </>
                      )}
                    </Button>
                  </motion.form>
                )}
              </AnimatePresence>
            </motion.div>

          </CardContent>
        </motion.div>
      </Card>
    </AuthFrame>
  )
}
