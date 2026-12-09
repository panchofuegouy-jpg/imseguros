# MAPA — IM SEGUROS (Isgleas Seguros)
Plataforma de gestión de una corredora: panel admin, área de clientes, pólizas, cobranza, siniestros y cumpleaños, con OCR de pólizas. Next.js, shadcn/Radix, Supabase.
_Actualizado 2026-12-08. Si cambia la estructura de carpetas, actualizá este mapa._

## Entradas
- Páginas: `app/` → `page.tsx`, `login`, `auth`, `forgot-password`, `reset-password`, `dashboard`
- Admin: `app/admin/` (`layout.tsx` monta la barra lateral persistente, `loading.tsx` el cargador) → `clientes`, `polizas`, `cobranza`, `facturacion`, `siniestros`, `cumpleanos`, `guia`
- Cliente: `app/cliente/` → `page.tsx`, `polizas`
- API (`app/api/`): `admin`, `attachments`, `claims`, `clients`, `collections`, `companies`, `create-client`, `ocr`, `ocr-webhook`, `policies`
- Base: `supabase-setup.sql`, `add-first-login-column.sql`, `migration-email-opcional.sql` (raíz), `migrations/` y `supabase/`

## Carpetas
- `components/`: `admin-layout.tsx`, `client-layout.tsx`, `policy-form.tsx`, `policy-ocr-update-dialog.tsx`, `multi-file-policy-uploader.tsx`, `client-*-content.tsx`, `birthdays-content.tsx`, `facturacion-filters.tsx`, `responsive-table.tsx` + carpetas `brand`, `charts`, `dashboard`, `help`, `operations`, `shell`, `ui` (shadcn: no leer)
- `lib/`: `theme-transition.ts`, `auth*.ts`, `admin-guard.ts`, `claims.ts`, `collections*.ts`, `collection-import*.ts`, `ocr-*.ts`, `parse-ocr-data.ts`, `policy-file-url.ts`, `whatsapp-share.ts`, `supabase/`, `help/`
- `hooks/` (use-first-login, use-toast, use-mobile) · `manualmarca/` · `docs/` · `src/`
- ⚠️ En la raíz hay dos archivos vacíos (0 bytes) llamados `next` y `my-v0-project@0.1.0`, creados por accidente; se pueden borrar a mano.

## Si querés tocar...
| Tarea | Andá a |
|---|---|
| Alta y edición de pólizas | `components/policy-form.tsx`, `app/admin/polizas`, `app/api/policies` |
| OCR de pólizas | `app/api/ocr*`, `lib/ocr-*.ts`, `lib/parse-ocr-data.ts` |
| Cobranza | `app/admin/cobranza`, `lib/collections*.ts`, `app/api/collections` |
| Siniestros | `app/admin/siniestros`, `lib/claims.ts`, `app/api/claims` |
| Cumpleaños | `app/admin/cumpleanos`, `components/birthdays-content.tsx` |
| Primer ingreso / contraseña | `hooks/use-first-login.ts`, `components/change-password-dialog.tsx` |
| Área del cliente | `app/cliente/`, `components/client-layout.tsx` |
| Barra lateral / topbar | `components/shell/desktop-rail.tsx`, `components/shell/app-shell.tsx` |
| Etiquetas aseguradora/tipo | `components/brand/insurance-tags.tsx` |
| Inicio (dashboard admin) | `app/admin/page.tsx`, `components/dashboard/`, `components/charts/` |
| Tablas | nueva migración en `migrations/` |
