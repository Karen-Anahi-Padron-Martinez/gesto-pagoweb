import { paymentsApi, type HistoryBody } from '../api/payments.api';
import type { SessionUser } from '../models/auth';
import type { Product } from '../models/catalog';
import type {
  HistoryFilters,
  OperationBody,
  Payment,
  PaymentOutcome,
  ReferenceForm,
  ReferenceValidation,
  ValidatedOperation,
} from '../models/payment';
import { AppError, toAppError } from '../utils/errors';
import { resultKindFromEstatus } from '../utils/paymentStatus';

export const HISTORY_PAGE_SIZE = 10;

const PENDING_MESSAGE =
  'No recibimos la confirmación del servicio. El pago quedó pendiente de confirmación; consulta su estado en unos minutos antes de intentarlo de nuevo.';

export interface ReferenceCheck {
  result: ReferenceValidation;
  operation: ValidatedOperation | null;
}

export async function validateReference(product: Product, form: ReferenceForm): Promise<ReferenceCheck> {
  const isTopUp = product.tipoOperacion === 'RECARGA';
  const { data } = await paymentsApi.validateReference({
    idProducto: product.idProducto,
    idServicio: product.idServicio,
    ...(isTopUp ? { telefono: form.valor } : { referencia: form.valor }),
  });
  const operation: ValidatedOperation | null = data.valida
    ? {
        product: data.producto ?? product,
        referencia: isTopUp ? null : (data.referencia ?? form.valor),
        telefono: isTopUp ? (data.telefono ?? form.valor) : null,
        monto: Math.round(form.monto * 100) / 100,
        mensaje: data.mensaje,
      }
    : null;
  return { result: data, operation };
}

/** Titular (del login) + operación validada. El backend vuelve a validar todo con el token. */
export function buildOperationBody(user: SessionUser, op: ValidatedOperation): OperationBody {
  if (!user.numeroCuenta) {
    throw new AppError('forbidden', 'Tu usuario no tiene una cuenta bancaria asociada.');
  }
  if (!user.curp && !user.rfc) {
    throw new AppError('forbidden', 'No pudimos identificar al titular. Cierra sesión y vuelve a entrar.');
  }
  return {
    ...(user.curp ? { curp: user.curp } : { rfc: user.rfc as string }),
    numeroCuenta: user.numeroCuenta,
    idProducto: op.product.idProducto,
    idServicio: op.product.idServicio,
    ...(op.telefono ? { telefono: op.telefono } : {}),
    ...(op.referencia ? { referencia: op.referencia } : {}),
    monto: op.monto,
  };
}

export async function requestVerificationCode(body: OperationBody) {
  return (await paymentsApi.requestCode(body)).data;
}

export function outcomeFromPayment(payment: Payment, fallbackMessage?: string | null): PaymentOutcome {
  const kind = resultKindFromEstatus(payment.estatus);
  const message =
    kind === 'pendiente'
      ? (payment.mensaje ?? PENDING_MESSAGE)
      : (payment.mensaje ?? payment.textoRespuesta ?? fallbackMessage ?? '');
  return { kind, message, payment };
}

/**
 * Aplica el pago e interpreta el resultado:
 * - 200: el estatus devuelto manda (solo EXITOSO es éxito).
 * - Timeout, sin red o 5xx (salvo 503): resultado desconocido, puede haberse cobrado -> PENDIENTE.
 * - 503: el proveedor no estaba disponible antes de reservar saldo, no hubo cargo -> ERROR.
 * - 4xx: la solicitud se rechazó antes de cobrar (código 2FA, saldo...) -> se relanza para corregir.
 */
export async function applyPayment(body: OperationBody, codigo: string, idempotencyKey: string): Promise<PaymentOutcome> {
  try {
    const { data, message } = await paymentsApi.apply({ ...body, codigo, idempotencyKey });
    return outcomeFromPayment(data, message);
  } catch (error) {
    const appError = toAppError(error);
    if (appError.kind === 'unavailable') {
      return { kind: 'error', message: `${appError.message} No se realizó ningún cargo.`, payment: null, errorKind: appError.kind };
    }
    if (['timeout', 'network', 'server', 'invalidResponse'].includes(appError.kind)) {
      return { kind: 'pendiente', message: PENDING_MESSAGE, payment: null, errorKind: appError.kind };
    }
    throw appError;
  }
}

export async function fetchPaymentDetail(upc: string): Promise<Payment> {
  return (await paymentsApi.detail(upc)).data;
}

export async function fetchHistory(filters: HistoryFilters, page: number) {
  const body: HistoryBody = {
    pagina: page,
    tamanio: HISTORY_PAGE_SIZE,
    ...(filters.estatus ? { estatus: filters.estatus } : {}),
    ...(filters.fechaDesde ? { fechaDesde: filters.fechaDesde } : {}),
    ...(filters.fechaHasta ? { fechaHasta: filters.fechaHasta } : {}),
  };
  return (await paymentsApi.history(body)).data;
}
