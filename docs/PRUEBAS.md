# Lista de verificación: pruebas obligatorias

Para cada prueba, el backend debe estar en ejecución, `npm run dev` levantado y la consola de red del
navegador abierta. Marca cada casilla al confirmar el resultado esperado contra el backend real.

## Ya verificado contra el backend real (16/11/2026)

Backend `onboarding-clientes` ejecutado sobre una base H2 desechable, con `PUNTORED_SCHEDULER_ENABLED=false`
para no consumir el cupo de Gestopago:

- Preflight CORS desde `http://localhost:5173` con `Authorization` y `Content-Type`: permitido.
- Registro (201) con el cuerpo exacto que genera el frontend; login correcto e incorrecto (400); logout y luego el token anterior responde 401.
- `GET /api/pagos/catalogo`: categorías, montos fijos y regex. El producto con `tipo_front` no vendible queda fuera.
- `referencia/validar`: referencia válida e inválida, teléfono válido e inválido; producto no permitido responde 400.
- `historial`: sin filtros, por estado, por rango de fechas, paginación y rango invertido (400). No aparecen pagos de otro titular.
- `detalle`: folio propio (200), folio de otro titular (404) y folio inexistente (404).
- Las 7 respuestas reales pasan los esquemas Zod del frontend.
- `npm test`: 42 pruebas unitarias en verde.

**Pendiente:** `solicitar-codigo` y `aplicar` necesitan Brevo y Gestopago reales, así que la sección 6
(Confirmación) y la 7 (Resultado) se prueban en el sandbox. Tampoco se probó la UI en el navegador; las
casillas de abajo siguen siendo obligatorias.

## Preparación

- [ ] `.env` del frontend con `VITE_API_BASE_URL` apuntando al backend.
- [ ] `CORS_ALLOWED_ORIGINS` del backend incluye `http://localhost:5173`.
- [ ] El catálogo `catalogo_productos_puntored` tiene al menos un servicio (`tipo_front` 1 o 2) y una recarga (`tipo_front` 0) activos.
- [ ] Al menos un producto tiene `logo_url` válido, otro tiene una URL rota y otro no tiene logo.
- [ ] Un servicio tiene `regex_referencia` configurada (por ejemplo `^\d{12}$`).
- [ ] La cuenta del usuario de prueba tiene saldo suficiente y el correo registrado recibe los códigos 2FA.
- [ ] Registro: el asistente no avanza con campos inválidos, "Atrás" conserva lo capturado y la empresa se puede dejar vacía.
- [ ] Login: tras la contraseña llega un código al correo; un código incorrecto muestra los intentos restantes; "Reenviar código" envía uno nuevo.
- [ ] "¿Olvidaste tu contraseña?": llega el código, la nueva contraseña funciona y la anterior ya no.
- [ ] Perfil → "Editar datos": se guardan los cambios, CURP y RFC aparecen bloqueados, cambiar el correo pide la contraseña.
- [ ] Al entrar (catálogo) se ve el saldo disponible en grande.
- [ ] Perfil muestra los datos y el saldo; tras un pago exitoso el saldo del encabezado se actualiza.

## 1. Login web

- [ ] Con campos vacíos, cada campo muestra un mensaje de "obligatorio" y no se envía la petición.
- [ ] Con una contraseña de menos de 8 caracteres se muestra el mensaje de longitud mínima.
- [ ] Con credenciales incorrectas aparece el mensaje del backend y no se crea sesión.
- [ ] Con credenciales correctas se entra al catálogo y la navegación muestra el nombre del usuario.
- [ ] Las mismas credenciales funcionan en la app móvil.
- [ ] Una petición autenticada lleva `Authorization: Bearer …` y el token nunca aparece en la URL.
- [ ] Recargar la página mantiene la sesión; cerrar la pestaña y abrir una nueva la pierde.
- [ ] Entrar a `/historial` sin sesión redirige a `/login`, y después del login se regresa a `/historial`.
- [ ] Si el token vence (o el backend responde 401), se cierra la sesión y aparece "Tu sesión expiró".
- [ ] "Cerrar sesión" llama a `POST /api/auth/logout`; después, el token anterior responde 401.
- [ ] Registro: un alta válida redirige al login con el usuario precargado y el aviso de registro completado.
- [ ] Registro: una CURP o RFC duplicados muestran el mensaje 409 del backend.

## 2. Catálogo

- [ ] El catálogo se carga de `GET /api/pagos/catalogo` (verificar en la consola de red) con skeletons mientras carga.
- [ ] Cada tarjeta muestra el nombre, el logo, la descripción (si existe), la categoría, el tipo y el ID del producto.
- [ ] Los productos se agrupan por categoría.
- [ ] La búsqueda por nombre filtra, sin distinguir acentos ni mayúsculas.
- [ ] El filtro por categoría funciona, y "Limpiar filtros" aparece cuando no hay resultados.
- [ ] La cuadrícula muestra 1 columna en móvil, 2–3 en tablet y 4 en escritorio.
- [ ] Con el backend apagado se muestra el estado de error, y "Reintentar" vuelve a cargar al encenderlo.
- [ ] Con el catálogo vacío se muestra el estado vacío.
- [ ] Al elegir un servicio se navega a la referencia con ese servicio, y al volver aparece "Último servicio usado".

## 3. Logos

- [ ] Un producto con `logo_url` válido muestra la imagen.
- [ ] Un producto con URL rota muestra las iniciales (sin ícono de imagen rota).
- [ ] Un producto sin logo muestra las iniciales.
- [ ] El logo también aparece en la referencia, la confirmación, el historial y el detalle.

## 4. Referencia correcta

- [ ] La pantalla identifica el servicio (nombre y logo).
- [ ] Con una referencia que cumple el formato, la validación se ve en verde con el servicio, la referencia y el importe.
- [ ] "Continuar al pago" se habilita solo después de la validación exitosa.
- [ ] Recarga: un teléfono de 10 dígitos se valida en verde.
- [ ] Monto fijo: el importe viene precargado y no se puede editar.

## 5. Referencia incorrecta

- [ ] Con una referencia vacía o con caracteres no permitidos, el error se muestra sin llamar a la API.
- [ ] Una referencia que no cumple `regex_referencia` se rechaza en el formulario antes de la API.
- [ ] Si el backend responde `valida: false`, se muestra en rojo con su mensaje.
- [ ] Un importe fuera de rango o con más de 2 decimales se rechaza en el formulario.
- [ ] "Continuar al pago" sigue deshabilitado mientras no haya una validación exitosa.
- [ ] Si se modifica la referencia o el importe después de validar, el botón se deshabilita de nuevo.
- [ ] Entrar directo a `/pagar/confirmacion` sin validación redirige a la referencia o al catálogo.

## 6. Confirmación de pago

- [ ] El resumen muestra el servicio, el logo, la referencia o el teléfono, la cuenta enmascarada, el importe y el total.
- [ ] "Enviar código" requiere marcar la casilla de autorización.
- [ ] Llega el código al correo y la pantalla muestra el correo enmascarado y la vigencia.
- [ ] Un código incorrecto muestra el error del backend y permite corregirlo sin salir de la pantalla.
- [ ] "Confirmar pago" abre el modal de confirmación explícita.
- [ ] Al pagar, el botón queda deshabilitado con indicador de carga y el modal no se puede cerrar.
- [ ] Hacer doble clic genera una sola petición `aplicar` (verificar en la consola de red).
- [ ] Un reintento de la misma operación envía la misma `idempotencyKey` y no genera un segundo cargo.

## 7. Resultado

- [ ] **Exitoso** (verde) solo cuando la respuesta trae `estatus: EXITOSO`, mostrando el folio (UPC) y la autorización.
- [ ] **Rechazado** (rojo) con el mensaje del servicio cuando `estatus` es `RECHAZADO`.
- [ ] **Pendiente** (ámbar) cuando `estatus` es `PENDIENTE` (por ejemplo, con el proveedor lento o el código 82).
- [ ] Pendiente: "Consultar estado" actualiza el resultado cuando el backend lo resuelve.
- [ ] **Pendiente** también ante timeout o corte de red durante `aplicar` (por ejemplo, con `VITE_PAYMENT_TIMEOUT_MS=1000` o apagando el backend a media petición). Nunca debe mostrarse éxito.
- [ ] **Error** cuando el backend responde 503 (proveedor no disponible), con el aviso de que no hubo cargo.
- [ ] Volver atrás desde el resultado no permite reenviar el pago.

## 8. Historial

- [ ] El historial se carga de `POST /api/pagos/historial` y solo muestra operaciones del usuario autenticado (comprobar con dos usuarios).
- [ ] Cada fila muestra el servicio, el logo, la fecha, la referencia, el importe, el folio y el estado (badge de color).
- [ ] El filtro por estado funciona.
- [ ] El filtro por rango de fechas funciona, y un rango invertido muestra un error.
- [ ] La paginación Anterior/Siguiente funciona y muestra el total de operaciones.
- [ ] Hay estados vacío y de error con "Reintentar".
- [ ] Al hacer clic en una operación se abre su detalle (`POST /api/pagos/detalle`) con toda la información.
- [ ] El folio de otro usuario escrito a mano en `/historial/:upc` muestra "No encontramos la información solicitada".
- [ ] La tabla en escritorio y las tarjetas en móvil se ven correctamente.

## Transversales

- [ ] Toda la app se puede usar solo con teclado y el foco es visible.
- [ ] Los campos tienen etiquetas y los errores se anuncian (atributos `aria-invalid` y `role="alert"`).
- [ ] No hay scroll horizontal en 360 px de ancho.
- [ ] La consola del navegador no muestra tokens, contraseñas ni datos de pago.
- [ ] `npm run build` termina sin errores.
