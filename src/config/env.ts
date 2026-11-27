/**
 * Configuración leída de variables de entorno de Vite (.env). Nada de URLs ni claves en el código.
 */
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

function resolveApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_BASE_URL;
  if (!raw) {
    throw new Error('VITE_API_BASE_URL no está definida. Copia .env.example a .env y configúrala.');
  }
  const url = new URL(raw);
  // HTTPS obligatorio salvo en desarrollo local
  if (url.protocol !== 'https:' && !LOCAL_HOSTS.has(url.hostname)) {
    throw new Error('VITE_API_BASE_URL debe usar HTTPS fuera de localhost.');
  }
  return `${url.origin}${url.pathname.replace(/\/+$/, '')}`;
}

const paymentTimeout = Number(import.meta.env.VITE_PAYMENT_TIMEOUT_MS);

export const env = {
  apiBaseUrl: resolveApiBaseUrl(),
  /** Timeout general de peticiones. */
  requestTimeoutMs: 20_000,
  /** El backend espera hasta 70 s a Gestopago al aplicar un pago. */
  paymentTimeoutMs: Number.isFinite(paymentTimeout) && paymentTimeout > 0 ? paymentTimeout : 90_000,
} as const;
