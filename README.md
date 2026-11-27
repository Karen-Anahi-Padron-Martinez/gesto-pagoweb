# Gesto Pago · Frontend web

Frontend de la plataforma de pago de servicios y recargas. Consume el backend REST
[`onboarding-clientes`](../onboarding-clientes), que integra las APIs de Gestopago (PuntoRed).
No hay datos simulados: todo lo que muestra la app viene del backend.

**Stack:** React 18, Vite, TypeScript, React Router 6, Axios, TanStack Query 5, React Hook Form,
Zod 4, Tailwind CSS 4 y Zustand.

## Requisitos

- Node.js 20 o superior (probado con Node 24) y npm.
- El backend `onboarding-clientes` en ejecución (por defecto en `http://localhost:8081`).

## Instalación

```bash
cd gestopago-web
npm install
cp .env.example .env        # en Windows PowerShell: Copy-Item .env.example .env
```

Edita `.env`:

| Variable | Descripción |
|---|---|
| `VITE_API_BASE_URL` | URL base del backend, sin barra final. Fuera de `localhost` **debe** usar HTTPS; si no, la app no arranca. |
| `VITE_PAYMENT_TIMEOUT_MS` | Tiempo máximo de espera de `POST /api/pagos/aplicar` (por defecto 90000). Debe ser mayor que los 70 s que el backend espera a Gestopago. |

`.env` está en `.gitignore`; solo se versiona `.env.example`.

## Configuración del backend

1. **CORS.** El origen del frontend debe estar en `CORS_ALLOWED_ORIGINS` del `.env` del backend.
   Para desarrollo: `CORS_ALLOWED_ORIGINS=http://localhost:8081,http://localhost:5173`.
2. **Inactividad de sesión.** `SESION_INACTIVIDAD_SEGUNDOS` (por defecto 900 s, igual que el JWT de 15 min).
3. **Catálogo.** Los productos salen de la tabla `catalogo_productos_puntored`, que el backend sincroniza
   con Gestopago. El logotipo, la descripción, la categoría y la expresión regular de la referencia se
   administran en esa tabla, porque Gestopago no los entrega. La sincronización no los sobrescribe:

   ```sql
   UPDATE catalogo_productos_puntored
      SET logo_url = 'https://cdn.ejemplo.com/logos/cfe.png',
          categoria = 'Luz',
          descripcion = 'Pago de recibo de luz',
          regex_referencia = '^\d{30}$'
    WHERE id_producto = 123;
   ```

   Al arrancar, el backend carga en esa tabla los productos de `src/main/resources/catalogo/productos_gestopago.json`
   (exportación del catálogo de Gestopago) que todavía no existan; nunca sobrescribe los que ya están. Para desactivarlo:
   `app.catalogo.semilla.enabled=false`.

   Si un campo está vacío, la app muestra las iniciales en lugar del logo, agrupa en "Recargas" o
   "Servicios" y solo valida la longitud de la referencia.

## Ejecución

```bash
npm run dev        # desarrollo en http://localhost:5173
npm run build      # typecheck + build de producción en dist/
npm run preview    # sirve dist/ localmente
npm run typecheck  # solo verificación de tipos
npm test           # pruebas unitarias (Vitest): interpretación de pagos, errores HTTP, redirecciones
```

En producción, sirve `dist/` detrás de HTTPS y configura el servidor para que todas las rutas
devuelvan `index.html` (la app usa rutas del lado del cliente).

## Flujo de la aplicación

1. **Registro / Login.** El registro es un asistente de 6 pasos (datos, identificación, contacto, domicilio,
   trabajo y acceso) que crea el cliente y su cuenta bancaria (`POST /api/clientes`). La empresa es opcional y no se
   captura biometría. El login es en dos pasos: usuario y contraseña (`POST /api/auth/login`) envían un código de
   6 dígitos al correo registrado, y el código (`POST /api/auth/login/verificar`) devuelve el JWT, que también acepta
   la app móvil. "¿Olvidaste tu contraseña?" (`/recuperar`) restablece la contraseña con un código enviado al correo.
2. **Perfil.** Datos del titular, saldo disponible (también visible en el encabezado) y cambio de contraseña
   (`/api/perfil`, `/api/perfil/saldo`, `/api/perfil/password`).
3. **Catálogo.** Búsqueda, filtro y agrupación por categoría.
4. **Referencia.** Validación local con las reglas del producto y luego `POST /api/pagos/referencia/validar`.
   "Continuar al pago" solo se habilita con una validación exitosa y vigente.
5. **Confirmación.** Resumen, aceptación explícita, código 2FA enviado al correo
   (`/api/pagos/solicitar-codigo`), modal de confirmación y `POST /api/pagos/aplicar` con llave de
   idempotencia.
6. **Resultado.** Exitoso, Rechazado, Pendiente de confirmación o Error, según la respuesta real.
7. **Historial y detalle.** `POST /api/pagos/historial` (filtrado por el token en el backend) y `POST /api/pagos/detalle`.

Más detalle en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md). Las pruebas manuales obligatorias
están en [docs/PRUEBAS.md](docs/PRUEBAS.md).

## Estructura

```
src/
  api/          cliente Axios + interceptores y un módulo por dominio
  services/     lógica de negocio sobre api/ (interpretación de pagos, filtros de catálogo)
  models/       tipos TypeScript y esquemas Zod (validan las respuestas JSON y los formularios)
  hooks/        useAuth, useCatalog, useValidateReference, usePayment, useHistory, useRegister
  components/   Button, Input, Select, Card, Modal, Loader, ErrorState, EmptyState, StatusBadge, ProviderLogo…
  pages/        Login, Register, Catalog, ReferenceValidation, PaymentConfirmation, PaymentResult, History, TransactionDetail
  routes/       router y guards (PrivateRoute, rutas públicas y guards del flujo de pago)
  store/        sesión y flujo de pago (Zustand)
  utils/        formato, errores, sanitización, estatus y almacenamiento seguro
  config/       lectura de variables de entorno
```
