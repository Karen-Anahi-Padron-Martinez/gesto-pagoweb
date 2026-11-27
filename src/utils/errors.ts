import { AxiosError, isAxiosError } from 'axios';
import { ZodError } from 'zod';

export type ErrorKind =
  | 'validation'
  | 'unauthorized'
  | 'forbidden'
  | 'notFound'
  | 'conflict'
  | 'unprocessable'
  | 'unavailable'
  | 'server'
  | 'timeout'
  | 'network'
  | 'invalidResponse'
  | 'unknown';

const FRIENDLY_MESSAGES: Record<ErrorKind, string> = {
  validation: 'Revisa los datos capturados.',
  unauthorized: 'Tu sesión expiró. Inicia sesión de nuevo.',
  forbidden: 'No tienes permiso para realizar esta operación.',
  notFound: 'No encontramos la información solicitada.',
  conflict: 'La operación entra en conflicto con otra ya registrada.',
  unprocessable: 'El servicio no pudo procesar la solicitud.',
  unavailable: 'El servicio no está disponible en este momento. Intenta más tarde.',
  server: 'Ocurrió un error en el servidor. Intenta más tarde.',
  timeout: 'El servidor tardó demasiado en responder.',
  network: 'No hay conexión con el servidor. Revisa tu conexión a internet.',
  invalidResponse: 'Recibimos una respuesta inesperada del servidor.',
  unknown: 'Ocurrió un error inesperado.',
};

/** Error normalizado de la aplicación: lo que la UI muestra siempre sale de aquí. */
export class AppError extends Error {
  readonly kind: ErrorKind;
  readonly status?: number;

  constructor(kind: ErrorKind, message?: string, status?: number) {
    super(message ?? FRIENDLY_MESSAGES[kind]);
    this.name = 'AppError';
    this.kind = kind;
    this.status = status;
  }
}

function kindFromStatus(status: number): ErrorKind {
  if (status === 400) return 'validation';
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'notFound';
  if (status === 409) return 'conflict';
  if (status === 422) return 'unprocessable';
  if (status === 503) return 'unavailable';
  if (status === 504) return 'timeout';
  if (status >= 500) return 'server';
  return 'unknown';
}

/**
 * El backend responde errores como {codigo, mensaje}. Los de Bean Validation vienen como
 * "Datos inválidos: {campo=mensaje, ...}"; se convierten a una lista legible sin nombres técnicos.
 */
function readableServerMessage(message: string): string {
  const match = message.match(/^(.*?):\s*\{(.*)\}\s*$/);
  if (!match) return message;
  const details = match[2]
    .split(/,\s*(?=[\w.]+=)/)
    .map((pair) => pair.split('=').slice(1).join('='))
    .filter(Boolean);
  return details.length ? `${match[1]}: ${details.join('; ')}` : message;
}

function fromAxios(error: AxiosError<unknown>): AppError {
  if (error.code === AxiosError.ECONNABORTED || error.code === AxiosError.ETIMEDOUT) {
    return new AppError('timeout');
  }
  if (!error.response) {
    return new AppError('network');
  }
  const { status, data } = error.response;
  const kind = kindFromStatus(status);
  const serverMessage =
    data && typeof data === 'object' && 'mensaje' in data && typeof data.mensaje === 'string'
      ? data.mensaje
      : undefined;

  // Mensajes de negocio (catálogo del backend) se muestran; los 5xx siempre con texto genérico
  const showServerMessage = serverMessage && status < 500 && status !== 401;
  return new AppError(kind, showServerMessage ? readableServerMessage(serverMessage) : undefined, status);
}

export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (isAxiosError(error)) return fromAxios(error);
  if (error instanceof ZodError) return new AppError('invalidResponse');
  return new AppError('unknown');
}

export function errorMessage(error: unknown): string {
  return toAppError(error).message;
}
