# Guía de estilo — Isgleas Seguros

Página viva con los componentes reales: **`/admin/guia`**. Tokens: **`app/globals.css`**.
Esta guía manda sobre cualquier estilo que se agregue. Si una pantalla nueva necesita algo que no está acá, primero se agrega acá.

## Para quién diseñamos

La usuaria principal es la dueña de la corredora: más de 55 años, no técnica, usa el sistema sola. Si una pantalla necesita que alguien se la explique, está mal diseñada o le falta ayuda en la propia pantalla.

## Principios (si hay que elegir, gana el primero)

1. **Que se entienda sola.** Cada pantalla tiene un título, una frase que explica para qué sirve y una acción principal evidente.
2. **Letra grande, contraste alto.** Nada por debajo de 14px. Cuerpo de 17px. Contraste WCAG AA mínimo.
3. **Palabras, no códigos.** «Vence en 3 días», no «3d». «Guardar cliente», no «Submit». Voseo rioplatense, nunca «tú».
4. **Petróleo = marca, LED = lo activo, hueso = el aire.** Un solo punto amarillo por pantalla. Nada de neón, gradientes ni vidrio.

## Identidad v2.0

La fuente de verdad es el **manual de marca v2.0**: `manualmarca/ISGLEAS-SEGUROS-manual-de-marca.html`.
Si algo de esta guía lo contradice, gana el manual. Reemplaza al manual 1.0 (Fraunces, latón y logotipo turquesa).

## Color

Tema claro por defecto; el oscuro es opcional (botón en el menú).

| Token | Claro | Uso |
|---|---|---|
| `--background` | `#f2efea` hueso | Fondo. Nunca blanco puro |
| `--card` | `#faf8f5` papel | Tarjetas, paneles, campos |
| `--foreground` | `#142224` tinta | Texto (15,2:1) |
| `--muted-foreground` | `#5a6664` | Texto secundario (5,6:1) |
| `--primary` | `#1f5257` petróleo 700 | Botón principal, enlaces activos |
| `--ring` | `#2f8f87` teal 500 | Foco, datos, ítem activo del menú. No para texto chico |
| `--secondary` / `--accent` | `#dcedea` bruma | Botón secundario, selección |
| `--led` | `#f4b63f` sol | **Uno por pantalla**: lo vigente, lo nuevo, la acción clave (`<Button variant="led">`). Nunca como texto sobre claro |
| `--sidebar` | `#ede9e2` | Menú lateral claro |
| `--border` / `--input` | `#dcd6cc` / `#d2cbbf` | Bordes |

**Estados** — pares `*-soft` (fondo) + `*-strong` (texto/ícono): `success`, `warning`, `danger`, `info`.
Un estado **siempre** lleva ícono + palabra (`<StatusBadge>`), nunca solo color.

**Gráficos** — `--chart-1` a `--chart-6`: petróleo, teal, teal claro, sol, gris y piedra.

**Prohibido:** `bg-red-500`, `text-green-600`, `#hex` o `bg-black` en componentes. Todo sale de tokens.

## Tipografía

- **Geist** (`font-sans`, por defecto): toda la interfaz. Títulos con `font-display` (700, −3 %).
- **Geist Mono** (`font-mono`): datos exactos — número de póliza, patente, fechas, montos chicos — y eyebrows (`eyebrow`).

| Clase | Tamaño | Uso |
|---|---|---|
| `font-display text-5xl` | 48 | Saludo de Inicio |
| `font-display text-4xl` | 40 | Título de página (`<PageHeader>`) |
| `font-display text-2xl` / `text-xl` | 26 / 22 | Sección / título de tarjeta |
| `text-lg font-semibold` | 19 | Nombre en una lista |
| `text-base` | 17 | Cuerpo |
| `text-sm` | 15 | Dato secundario |
| `font-mono font-medium` | — | Número de póliza, patente, fechas |
| `eyebrow` | 12 mono | Antetítulos en mayúsculas, +8 % |

La escala está redefinida en `@theme` (`--text-xs` = 14px, etc.), así que `text-xs` ya no es diminuto. No usar `text-[10px]` ni similares.

## Espacio, forma y movimiento

- Radios: badges `rounded-sm` (8), botones y campos `rounded-md` (12), tarjetas `rounded-lg`/`rounded-2xl` (16–24).
- Sombras suaves de dos capas (`--shadow-card`).
- Alto mínimo de lo que se toca: **44px** (`h-11`); 48px en celular.
- Movimiento: `--dur-rapido` 120 ms (hover, foco), `--dur-base` 200 ms (menús, tabs), `--dur-lento` 320 ms (modales). Se respeta `prefers-reduced-motion`.

## Logo e íconos

- `components/brand/isgleas-logo.tsx`: `IsgleasLogo` (tono `claro` u `oscuro`) e `IsgleasSymbol`. Siempre con «SEGUROS» debajo.
- `public/brand/`: logo en PNG claro y negativo, ícono simple en SVG.
- Íconos PWA (`public/icon-*.png`, `apple-touch-icon.png`) con el Refugio completo; `favicon.ico` con la versión simple.

## Componentes de marca (`components/brand/`)

| Componente | Para qué |
|---|---|
| `PageHeader` | Eyebrow + título + frase + acciones. Toda pantalla empieza con uno |
| `SectionCard` | Bloque con título y cuerpo |
| `StatCard` | Una cifra grande con su explicación; clickeable si tiene `href` |
| `StatusBadge`, `ExpiryBadge`, `RenewalStatusBadge` | Estados con ícono + palabra |
| `EmptyState` | Vacío que enseña: qué va acá y botón para hacerlo |
| `HelpTip` | «?» que explica un campo (popover, funciona con toque) |
| `AuthFrame` + `AuthHero` | Marco de login y recuperación de contraseña, con el Refugio animado |

Formatos en `lib/format.ts`: `formatDate` (15/10/2026), `formatDateLong` (15 de octubre), `formatMoney` ($ 12.500 / U$S 1.200), `daysUntil`, `relativeDays`.
**Fechas `AAAA-MM-DD` siempre con `parseDateOnly`/`formatDate`**: `new Date("2026-09-30")` se lee en UTC y en Uruguay muestra el día anterior.

## Estructura de la app

- `components/shell/app-shell.tsx`: menú lateral agrupado («Día a día» / «Gestión»), barra superior, barra inferior en celular.
- Barra superior del admin: buscador global (Ctrl/⌘ K), «Nuevo cliente», «Ayuda».
- Las páginas pueden montar controles propios en `#admin-topbar-actions` (fila debajo de la barra superior; se oculta si está vacía).

## Ayuda integrada

- Contenido en `lib/help/content.ts`: preguntas frecuentes por ruta y recorridos guiados (driver.js).
- Los recorridos apuntan a `data-tour="..."`. Al agregar una pantalla o un botón importante, agregar su `data-tour` y su pregunta frecuente.
- El recorrido de bienvenida se lanza solo la primera vez en Inicio (se recuerda en `localStorage`).

## Tono de voz

- Frases cortas, verbo primero: «Avisale al cliente», «Registrar pago».
- Errores que dicen qué hacer: «El email o la contraseña no coinciden. Revisalos y probá de nuevo.»
- Confirmaciones de borrado explícitas: «¿Eliminar a este cliente?» → «Sí, eliminar cliente» / «No, volver».
- Glosario: *Por vencer* (no «Renovaciones»), *ficha del cliente* (no «detalles»), *Cargar pólizas desde PDF* (no «con IA»).
