import { request } from './client';
import { env } from '../config/env';
import { pageSchema } from '../models/api';
import {
  codeRequestSchema,
  paymentSchema,
  referenceValidationSchema,
  type EstatusPago,
  type OperationBody,
} from '../models/payment';

export interface ValidateReferenceBody {
  idProducto: number;
  idServicio: number;
  referencia?: string;
  telefono?: string;
}

export interface ApplyPaymentBody extends OperationBody {
  codigo: string;
  idempotencyKey: string;
}

export interface HistoryBody {
  estatus?: EstatusPago;
  fechaDesde?: string;
  fechaHasta?: string;
  pagina: number;
  tamanio: number;
}

export const paymentsApi = {
  validateReference: (body: ValidateReferenceBody) =>
    request(referenceValidationSchema, { method: 'POST', url: '/api/pagos/referencia/validar', data: body }),

  requestCode: (body: OperationBody) =>
    request(codeRequestSchema, { method: 'POST', url: '/api/pagos/solicitar-codigo', data: body }),

  apply: (body: ApplyPaymentBody) =>
    request(paymentSchema, { method: 'POST', url: '/api/pagos/aplicar', data: body, timeout: env.paymentTimeoutMs }),

  history: (body: HistoryBody) =>
    request(pageSchema(paymentSchema), { method: 'POST', url: '/api/pagos/historial', data: body }),

  detail: (upc: string) => request(paymentSchema, { method: 'POST', url: '/api/pagos/detalle', data: { upc } }),
};
