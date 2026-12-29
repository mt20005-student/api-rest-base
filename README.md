# Funeraria Nueva España · Frontend web

Frontend en **Next.js 16 (App Router) + TypeScript + Tailwind CSS v4 + shadcn/ui + SWR** para consumir el API REST en Rust/Axum de este repositorio (`src/`, `/api/v1`).

El backend Rust sigue una arquitectura limpia (dominio → casos de uso → infraestructura → presentación); este frontend replica esa separación del lado del cliente:

| Capa | Carpeta | Responsabilidad |
| --- | --- | --- |
| Dominio / contrato | `lib/api/types.ts` | Tipos TypeScript espejo de las entidades Rust (`Decimal` como `string`, fechas ISO, respuestas `{ error }`) |
| Acceso a datos | `lib/api/client.ts`, `lib/api/resources.ts` | Cliente HTTP tipado (`apiFetch`, `ApiError`) y un recurso por endpoint del API |
| Estado / casos de uso UI | `lib/hooks/use-api.ts`, `lib/hooks/use-lineas-documento.ts` | Hooks SWR (`useApiQuery`, `useCrudResource`, `useApiMutation`) con invalidación cruzada entre módulos |
| Presentación | `app/(app)/**`, `components/**` | Páginas, tablas genéricas, formularios declarativos y diálogos por módulo |

## Cómo se conecta con el API Rust

El navegador siempre llama a `/api/v1/...`. Existen tres modos de funcionamiento:

1. **Proxy al backend Rust (recomendado en desarrollo y Vercel)**  
   Define `RUST_API_URL` (server-side) con el origen del servidor Rust, por ejemplo:
   ```bash
   # .env.local del frontend
   RUST_API_URL=http://localhost:8080
   ```
   `app/api/v1/[...path]/route.ts` reenvía `/api/v1/<ruta>` → `${RUST_API_URL}/api/v1/<ruta>` y `/api/v1/health` → `${RUST_API_URL}/health`, conservando método, query, cuerpo y cabeceras. Sin problemas de CORS.

2. **Llamada directa del navegador**  
   Define `NEXT_PUBLIC_API_URL` con la URL completa del API v1:
   ```bash
   NEXT_PUBLIC_API_URL=https://mi-api.ejemplo.com/api/v1
   ```
   El backend Rust ya tiene `CorsLayer::permissive()`, así que la llamada directa funciona. El proxy queda fuera del flujo.

3. **Modo demostración (por defecto si no hay variables)**  
   Si no defines ninguna de las dos variables, `/api/v1/*` responde desde `lib/mock/backend.ts`: un backend en memoria que implementa el mismo contrato REST (CRUD de catálogos, compras/ventas con kardex y stock, conteos con ajustes, servicios, paquetes, auditoría con filtros y errores `{ "error": ... }`). Sirve para desarrollar y para el preview de v0; el panel lateral indica "Datos de demostración" o "API Rust conectada" según el caso.

### Ejecutar el backend Rust y el frontend juntos

1. Si no tienes `.env`, cópialo desde `.env.example`. Si ya existe, consérvalo y añade/configura `JWT_SECRET` y `AUTH_BOOTSTRAP_KEY` con valores aleatorios diferentes (además de `DATABASE_URL`). `JWT_SECRET` debe tener al menos 32 bytes.
2. En una base nueva, aplica `base.sql`. Si ya existe la base del proyecto, aplica solo la migración:
   ```bash
   psql "$DATABASE_URL" -f migrations/0001_usuarios_acceso.sql
   ```
3. Inicia el backend: `cargo run` (configurado en puerto 5000 por el ejemplo).
4. Crea la primera cuenta una sola vez. Con las variables cargadas en la terminal, por ejemplo `set -a; source .env; set +a`:
   ```bash
   curl -X POST http://localhost:5000/api/v1/auth/bootstrap \
     -H "Content-Type: application/json" \
     -H "X-Bootstrap-Key: $AUTH_BOOTSTRAP_KEY" \
     -d '{"nombre":"Administrador","email":"admin@funeraria.local","password":"CambiarEstaClave123!"}'
   ```
   El bootstrap solo crea la cuenta si la tabla aún está vacía. Después de crearla, elimina `AUTH_BOOTSTRAP_KEY` del entorno y guarda la contraseña en un gestor seguro.
5. En otra terminal, inicia Next: `npm install && RUST_API_URL=http://localhost:5000 npm run dev` (`http://localhost:3000`). Ingresa en `/login` con la cuenta creada.

En modo demostración (sin `RUST_API_URL` ni `NEXT_PUBLIC_API_URL`), el login acepta cualquier correo válido y contraseña de 8 o más caracteres; ese modo usa datos en memoria y **no es autenticación real**.

## Endpoints consumidos

Base: `/api/v1`

| Módulo | Endpoints | Vista |
| --- | --- | --- |
| Salud | `GET /health` | Indicador de conexión en la barra lateral |
| Autenticación | `POST /auth/bootstrap` (solo primera cuenta, requiere `X-Bootstrap-Key`), `POST /auth/login`, `GET /auth/me` | `/login`; sesión JWT compartida por el cliente API |
| Catálogos | `tipos_proveedor`, `categorias_articulo`, `unidades_medida`, `tipos_documento`, `estados_servicio`, `tipos_movimiento`, `acciones_auditoria`: `GET /`, `POST /`, `GET/PATCH/DELETE /{id}`, `PATCH /{id}/desactivar` | `/catalogos` |
| Proveedores | CRUD + `PATCH /{id}/desactivar` | `/proveedores` |
| Artículos | CRUD + `PATCH /{id}/desactivar` + `GET /resumen-existencias` + `GET /alertas-stock-bajo` | `/articulos`, panel |
| Paquetes | CRUD + `PATCH /{id}/desactivar` + `POST /{id}/detalles` + `DELETE /{id}/detalles/{detalle_id}` | `/paquetes` |
| Compras | `GET /`, `POST /` (con detalles), `GET /{id}` (cabecera + detalles), `PATCH`, `DELETE` | `/compras` |
| Ventas | `GET /`, `POST /` (con detalles), `GET /{id}` (cabecera + detalles), `PATCH`, `DELETE` | `/ventas` |
| Servicios funerarios | CRUD + `PATCH /{id}/estado` | `/servicios` |
| Conteos físicos | `GET /`, `POST /`, `GET /{id}`, `DELETE /{id}`, `POST /{id}/aplicar-ajustes` | `/conteos` |
| Movimientos | `GET /`, `POST /`, `GET /{id}`, `GET /articulo/{articulo_id}` | `/movimientos` |
| Bitácora | `GET /` (filtros `tabla_afectada`, `registro_id`, `accion_auditoria_id`), `GET /{id}`, `POST /` | `/auditoria`, panel |

Notas del contrato:
- Los `Decimal` de Rust viajan como **string** (`"1250.00"`). El frontend los tipa como `string`, los envía como string y los formatea con `lib/format.ts`.
- Los errores de dominio llegan como `{ "error": "mensaje" }` con códigos 400/401/404/409/500; `ApiError` expone `message` y `status`, y las mutaciones lo muestran con un toast.
- Login devuelve `access_token`, `token_type`, `expires_at` y `user`. El cliente adjunta `Authorization: Bearer <JWT>` en las solicitudes; `/health`, `/auth/login` y `/auth/bootstrap` son públicos, el resto de `/api/v1` requiere token válido.
- Las fechas de documento son `YYYY-MM-DD` y los timestamps RFC 3339.

## Estructura del proyecto

```
app/
  layout.tsx                Fuentes (Inter + Newsreader), metadata, Toaster, SWR
  globals.css               Tokens semánticos (tema piedra/pino/latón)
  api/v1/[...path]/route.ts Proxy al API Rust + fallback de demostración
  (app)/
    layout.tsx              Shell con barra lateral y navegación móvil
    page.tsx                Panel general
    articulos|movimientos|conteos|paquetes|proveedores/
    servicios|ventas|compras|catalogos|auditoria/
components/
  layout/app-shell.tsx      Navegación, estado de conexión al API
  shared/                   DataTable, EntityFormDialog, CrudManager, ConfirmDialog,
                            PageHeader, MetricStrip, EmptyState, ErrorState, badges
  panel/, articulos/, ventas/, compras/, conteos/, paquetes/, servicios/,
  movimientos/, proveedores/, catalogos/, auditoria/, documentos/
lib/
  api/                      client.ts, resources.ts, types.ts
  hooks/                    use-api.ts (SWR + mutaciones), use-lineas-documento.ts
  mock/backend.ts           Backend de demostración en memoria (semilla incluida)
  format.ts, navigation.ts, utils.ts
```

## Patrones de escalabilidad

- **Un recurso por endpoint**: `lib/api/resources.ts` centraliza URLs y métodos; agregar un módulo nuevo es añadir su recurso y su tipo.
- **CRUD declarativo**: `CrudManager` + `EntityField[]` + `DataTableColumn<T>[]` generan tabla, búsqueda, filtro, paginación, formulario con validación, confirmación de borrado/desactivación y toasts. Los catálogos completos se resuelven con configuración, sin duplicar UI.
- **Formularios por descriptor** (`EntityFormDialog`): tipos `text | textarea | number | date | select | switch | email | tel`, validación requerida/numérica, `disabledOnEdit`, `hideOnEdit`, `valueType` para enviar IDs como número y decimales como string.
- **Invalidación por prefijos SWR**: mutar una venta invalida `ventas`, `articulos` (incluye `:resumen` y `:alertas`), `movimientos`, `bitacora` y `conteos`, manteniendo el panel y las tablas sincronizadas.
- **Documentos con líneas** (ventas y compras): hook `useLineasDocumento` + `LineasEditor` compartidos; autocompletan precio/costo desde el artículo, muestran disponibilidad y advierten si la cantidad supera la existencia.

## Scripts

```bash
npm run dev        # desarrollo
npm run build      # build de producción
npm run start      # servir el build
npm run typecheck  # tsc --noEmit
```

## Seguridad

`next.config.ts` agrega cabeceras base (`X-Content-Type-Options`, `Referrer-Policy`, `Strict-Transport-Security` en producción, `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy`). El backend almacena contraseñas con Argon2id y firma JWT HS256; usa expiración corta configurable (`JWT_EXPIRATION_SECONDS`) y verifica que la cuenta siga activa en PostgreSQL. El proxy Next reenvía `Authorization` al backend. El frontend conserva el token y su vencimiento en `localStorage`, por lo que la sesión se comparte entre pestañas y sobrevive al cierre del navegador hasta que el JWT expire o el usuario cierre sesión. Para producción, sirve siempre sobre HTTPS y considera una cookie `HttpOnly`, `Secure`, `SameSite` en el BFF para mitigar exposición del token ante XSS. No publiques `JWT_SECRET` ni `AUTH_BOOTSTRAP_KEY` y desactiva/retira esta última tras el primer alta.
