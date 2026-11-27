# Arquitectura del frontend Gesto Pago

## 1. Capas

```mermaid
flowchart TD
    P[pages/] --> H[hooks/]
    P --> C[components/]
    H --> S[services/]
    H --> ST[store/]
    S --> A[api/]
    A --> M[models/ · esquemas Zod]
    A --> CL[api/client.ts · Axios + interceptores]
    CL --> ST
    CL --> B[(Backend onboarding-clientes)]
```

| Capa | Responsabilidad | No hace |
|---|---|---|
| `pages/` | Componer la pantalla, formularios (React Hook Form + Zod) y navegación. | Llamar a Axios ni interpretar respuestas. |
| `components/` | UI reutilizable y accesible, sin estado de negocio. | Conocer endpoints. |
| `hooks/` | Conectar TanStack Query y los stores con los servicios (carga, éxito, error y caché). | Lógica de negocio. |
| `services/` | Reglas de negocio: armar el cuerpo del pago, interpretar el resultado, filtrar y agrupar el catálogo. | Manejar HTTP directamente. |
| `api/` | Un módulo por dominio (`auth`, `clients`, `catalog`, `payments`). Cada respuesta se valida con su esquema. | Decidir qué mostrar. |
| `models/` | Tipos y esquemas Zod de requests, responses y formularios (serialización y deserialización JSON). | — |
| `store/` | Sesión y flujo de pago (Zustand). | — |
| `utils/` | Formato de moneda y fecha, normalización de errores, sanitización y estatus. | — |
| `routes/` | Router, `PrivateRoute`, `PublicOnlyRoute` y guards del flujo de pago. | — |

## 2. Endpoints consumidos

Base: `VITE_API_BASE_URL`. Todas las respuestas exitosas vienen envueltas en
`{ exito, mensaje, datos, timestamp }`; los errores, en `{ codigo, mensaje }`.

| Método | Ruta | Auth | Uso | Respuesta (`datos`) |
|---|---|---|---|---|
| POST | `/api/auth/login` | Pública | Login paso 1 con `{ username, password }`: envía un código al correo | `LoginDesafioResponse`: `requiereCodigo`, `username`, `correoEnmascarado`, `codigoExpiraEn` (sin token) |
| POST | `/api/auth/login/verificar` | Pública | Login paso 2 con `{ username, codigo }` | `LoginResponse`: `accessToken`, `expiraEn`, `numeroCuenta`, `curp`, `rfc`, `clienteNombreCompleto` |
| POST | `/api/auth/recuperar/solicitar` | Pública | `{ identificador }` (usuario o correo): envía un código de recuperación | Mismo mensaje exista o no la cuenta |
| POST | `/api/auth/recuperar/restablecer` | Pública | `{ identificador, codigo, nuevaPassword }` | Cierra la sesión abierta |
| POST | `/api/perfil` | Bearer | Perfil del titular del token | `PerfilResponse` |
| POST | `/api/perfil/actualizar` | Bearer | Datos personales, contacto, domicilio y trabajo. Sin `curp`/`rfc` (enviarlos responde 400); cambiar el correo exige `passwordActual` | `PerfilResponse` |
| POST | `/api/perfil/saldo` | Bearer | Saldo de la cuenta del titular | `SaldoResponse`: `saldoDisponible`, `numeroCuenta` |
| POST | `/api/perfil/password` | Bearer | `{ passwordActual, nuevaPassword }` | — |
| POST | `/api/auth/logout` | Bearer | Invalida la sesión en el backend | `null` |
| GET | `/api/catalogos` | Pública | Opciones del formulario de registro | Sexos, estados civiles, nacionalidades, ocupaciones, estados y países |
| POST | `/api/clientes` | Pública | Registro de cliente y cuenta (`ClienteRegistrationRequest`) | `ClienteResponse` |
| GET | `/api/pagos/catalogo` | Bearer | Catálogo vendible | `ProductoPagoResponse[]` |
| POST | `/api/pagos/referencia/validar` | Bearer | `{ idProducto, idServicio, referencia \| telefono }` | `{ valida, mensaje, referencia, telefono, producto }` |
| POST | `/api/pagos/solicitar-codigo` | Bearer | Titular + operación; envía un código 2FA al correo | `{ correoEnmascarado, expiraEn, … }` |
| POST | `/api/pagos/aplicar` | Bearer | Titular + operación + `codigo` + `idempotencyKey` | `PagoResponse` |
| POST | `/api/pagos/historial` | Bearer | `{ estatus?, fechaDesde?, fechaHasta?, pagina, tamanio }` | `PageResponse<PagoResponse>` |
| POST | `/api/pagos/detalle` | Bearer | `{ upc }` | `PagoResponse` |

**Endpoints nuevos en el backend.** `catalogo`, `referencia/validar`, `historial` y `detalle` se
agregaron en `PagoConsultaController`. El historial y el detalle se filtran por el titular del JWT: el
cliente no envía su identidad y un folio de otro titular responde 404. El login ahora devuelve `curp`
y `rfc`, porque `solicitar-codigo` y `aplicar` los exigen en el body y el backend comprueba que
coincidan con el token.

**Limitación del proveedor.** Gestopago no ofrece una consulta de referencia: no hay titular, adeudo ni
vencimiento. `referencia/validar` verifica el formato contra el catálogo (longitud y `regex_referencia`)
y el importe lo captura el usuario dentro de `montoMinimo`/`montoMaximo`. El flujo de pago aplica la
misma regex, así que una referencia aceptada en la validación también se acepta al pagar.

## 3. Sesión y seguridad

- **Token.** El backend emite un JWT Bearer (no hay cookie httpOnly). Se guarda en memoria (Zustand) y
  en `sessionStorage` junto con su expiración, que se borra al cerrar la pestaña. Al recargar se
  descarta si ya venció, y un temporizador cierra la sesión al vencer. Nunca se guarda la contraseña.
- **Interceptor de request.** Agrega `Authorization: Bearer …`. El token nunca va en la URL.
- **Interceptor de response.** Convierte cualquier error en `AppError`. Ante un 401 (salvo en login y
  logout) limpia la sesión, y `PrivateRoute` redirige a `/login` con el aviso "Tu sesión expiró".
- **Logout.** Llama a `POST /api/auth/logout` y limpia la sesión local, la caché de TanStack Query y
  el flujo de pago, aunque la llamada falle.
- **Redirección tras login.** Solo a rutas internas (`safeInternalPath` rechaza `//host`, `\` y URLs
  absolutas).
- **Entradas.** Zod valida cada formulario y se sanitizan los valores (solo dígitos en teléfonos y
  códigos, mayúsculas en CURP/RFC, sin caracteres de control). React escapa todo lo que se muestra.
  Los logos solo se cargan desde URLs `http(s)` y con `referrerPolicy="no-referrer"`.
- **Respuestas.** Cada respuesta se valida con Zod antes de llegar a la UI; si una no es válida, se
  muestra un error genérico.
- **HTTPS.** `config/env.ts` rechaza una `VITE_API_BASE_URL` sin HTTPS fuera de localhost.
- **Logs.** No se registra en consola ningún dato de pago, token ni credencial. El `ErrorBoundary`
  solo registra el nombre del error y únicamente en desarrollo.
- **Contrato estricto.** El backend usa `fail-on-unknown-properties=true`, por eso los servicios envían
  exactamente los campos del DTO (por ejemplo, `confirmPassword` se elimina antes del registro).

## 4. Flujo de pago e integridad

```mermaid
sequenceDiagram
    actor U as Usuario
    participant F as Frontend
    participant B as Backend
    U->>F: Elige servicio (catálogo)
    U->>F: Captura referencia + importe
    F->>F: Zod: formato, regex del producto, rango de monto
    F->>B: POST /api/pagos/referencia/validar
    B-->>F: valida true/false + mensaje
    Note over F: "Continuar al pago" solo con valida=true y sin cambios posteriores
    U->>F: Acepta el cargo
    F->>B: POST /api/pagos/solicitar-codigo
    B-->>U: Código 2FA por correo
    U->>F: Captura el código + confirma en el modal
    F->>B: POST /api/pagos/aplicar (idempotencyKey)
    B-->>F: PagoResponse (EXITOSO / RECHAZADO / PENDIENTE…)
    F->>U: Pantalla de resultado
```

- **Guards.** `/pagar/referencia` requiere un servicio elegido. `/pagar/confirmacion` requiere una
  validación exitosa en el store; si la operación ya terminó, redirige al resultado y no permite
  reenviarla. `/pagar/resultado` requiere un resultado.
- **Cualquier cambio invalida la validación.** Si el usuario modifica la referencia o el importe después
  de validar, la validación se descarta y el botón vuelve a deshabilitarse.
- **Doble envío.** El botón se deshabilita mientras hay una solicitud en curso, el modal queda
  bloqueado, el handler ignora un segundo clic y las mutaciones nunca se reintentan solas. Cada
  operación tiene una sola `idempotencyKey` (UUID en `sessionStorage`), así que reintentar o recargar
  la página reutiliza la misma llave y el backend no cobra dos veces.

### Interpretación del resultado

| Respuesta de `aplicar` | Pantalla |
|---|---|
| 200 con `estatus = EXITOSO` | **Exitoso** (verde). Es el único caso de éxito. |
| 200 con `RECHAZADO` o `REVERSADO` | **Rechazado** (rojo), con el mensaje del servicio. |
| 200 con `PENDIENTE`, `TIMEOUT`, `EN_CONCILIACION` o un estatus desconocido | **Pendiente de confirmación** (ámbar). |
| Timeout, sin red, 5xx (excepto 503) o respuesta ilegible | **Pendiente de confirmación**: el cargo pudo aplicarse. |
| 503 (proveedor no disponible antes de reservar saldo) | **Error**, con la aclaración de que no hubo cargo. |
| 400 / 403 / 404 / 409 / 422 | Error en la misma confirmación (código incorrecto, saldo…); se corrige y se reintenta. |

**Consultar estado** en un pendiente: con folio usa `POST /api/pagos/detalle`; sin folio (se perdió la
respuesta) reenvía la misma solicitud con la misma llave, que el backend responde sin volver a cobrar.

## 5. Manejo de errores

`utils/errors.ts` traduce todo a `AppError` con un mensaje en español:

| Caso | Mensaje |
|---|---|
| 400 / 409 / 422 | El mensaje de negocio del backend (los errores de Bean Validation se convierten en una lista legible). |
| 401 | "Tu sesión expiró. Inicia sesión de nuevo." (y se cierra la sesión). |
| 403 | "No tienes permiso para realizar esta operación." |
| 404 | "No encontramos la información solicitada." |
| 503 | "El servicio no está disponible en este momento." |
| 5xx | Mensaje genérico; nunca se muestra el detalle del servidor. |
| Timeout / sin red | "El servidor tardó demasiado…" / "No hay conexión con el servidor…" |

Las consultas se reintentan hasta 2 veces solo ante fallas transitorias (red, timeout, 5xx). El
`ErrorBoundary` captura errores de renderizado. Todas las pantallas muestran estados de carga
(skeletons o spinners), error con "Reintentar" y vacío.

## 6. Persistencia

| Dato | Dónde | Por qué |
|---|---|---|
| Token, expiración y datos básicos del usuario | `sessionStorage` (`gp.session`) | Sobrevive a recargas y se borra al cerrar la pestaña. |
| Servicio elegido, validación, `idempotencyKey` y resultado | `sessionStorage` (`gp.paymentFlow`) | Recargar no rompe el flujo ni genera un segundo cobro. |
| Último servicio usado | `localStorage` (`gp.lastProduct`) | Acceso rápido "Pagar de nuevo". No contiene datos del usuario. |
| Código 2FA | Solo en memoria | No se persiste. |

El acceso a `storage` nunca lanza excepciones (`utils/storage.ts`): sin almacenamiento la app funciona
igual, solo sin persistencia.
