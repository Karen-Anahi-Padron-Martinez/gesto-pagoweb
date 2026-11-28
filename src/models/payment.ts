import { z } from 'zod';
import { moneySchema } from './api';
import { productSchema, type Product } from './catalog';
import { compileRegex } from '../utils/sanitize';
import type { ErrorKind } from '../utils/errors';

export const ESTATUS_PAGO = ['EXITOSO', 'RECHAZADO', 'PENDIENTE', 'TIMEOUT', 'EN_CONCILIACION', 'REVERSADO'] as const;
export type EstatusPago = (typeof ESTATUS_PAGO)[number];

/** PagoResponse del backend (aplicar, historial y detalle). */
export const paymentSchema = z.object({
  upc: z.string().nullish(),
  idempotencyKey: z.string().nullish(),
  numeroCuenta: z.string().nullish(),
  idProducto: z.number().nullish(),
  idServicio: z.number().nullish(),
  telefono: z.string().nullish(),
  referencia: z.string().nullish(),
  monto: moneySchema.nullish(),
  comision: moneySchema.nullish(),
  // Un estatus desconocido nunca se trata como éxito: se interpreta como pendiente
  estatus: z.string(),
  idTxProveedor: z.string().nullish(),
  numAutorizacion: z.string().nullish(),
  codigoRespuesta: z.string().nullish(),
  textoRespuesta: z.string().nullish(),
  mensaje: z.string().nullish(),
  fechaCreacion: z.string().nullish(),
  fechaActualizacion: z.string().nullish(),
  nombreProducto: z.string().nullish(),
  nombreServicio: z.string().nullish(),
  categoria: z.string().nullish(),
  logoUrl: z.string().nullish(),
  leyenda: z.string().nullish(),
});
export type Payment = z.infer<typeof paymentSchema>;

/** ValidacionReferenciaResponse (POST /api/pagos/referencia/validar). */
export const referenceValidationSchema = z.object({
  valida: z.boolean(),
  mensaje: z.string(),
  referencia: z.string().nullish(),
  telefono: z.string().nullish(),
  producto: productSchema.nullish(),
});
export type ReferenceValidation = z.infer<typeof referenceValidationSchema>;

/** SolicitarCodigoPagoResponse (POST /api/pagos/solicitar-codigo). */
export const codeRequestSchema = z.object({
  mensaje: z.string().nullish(),
  metodo2fa: z.string().nullish(),
  requiereConfiguracion2fa: z.boolean().nullish(),
  secreto2fa: z.string().nullish(),
  otpauthUri2fa: z.string().nullish(),
  qrCodeDataUrl: z.string().nullish(),
  correoEnmascarado: z.string().nullish(),
  numeroCuenta: z.string().nullish(),
  idProducto: z.number().nullish(),
  idServicio: z.number().nullish(),
  monto: moneySchema.nullish(),
  expiraEn: z.string().nullish(),
});
export type CodeRequest = z.infer<typeof codeRequestSchema>;

/** Operación validada y lista para confirmar. */
export interface ValidatedOperation {
  product: Product;
  referencia: string | null;
  telefono: string | null;
  monto: number;
  mensaje: string;
}

/** Cuerpo común de solicitar-codigo y aplicar (titular + operación). */
export interface OperationBody {
  curp?: string;
  rfc?: string;
  numeroCuenta: string;
  idProducto: number;
  idServicio: number;
  telefono?: string;
  referencia?: string;
  monto: number;
}

export type ResultKind = 'exito' | 'rechazado' | 'pendiente' | 'error';

export interface PaymentOutcome {
  kind: ResultKind;
  message: string;
  payment: Payment | null;
  errorKind?: ErrorKind;
}

/** Formulario de referencia + monto, construido con las reglas del producto. */
export function buildReferenceFormSchema(product: Product) {
  const regex = compileRegex(product.regexReferencia);
  const min = product.montoMinimo ?? 0.01;
  const max = product.montoMaximo ?? Number.MAX_SAFE_INTEGER;

  const valor =
    product.tipoOperacion === 'RECARGA'
      ? z.string().trim().regex(/^\d{10}$/, 'El teléfono celular debe tener 10 dígitos')
      : z
          .string()
          .trim()
          .min(1, 'La referencia es obligatoria')
          .max(100, 'La referencia no debe exceder 100 caracteres')
          .regex(/^[A-Za-z0-9\- ]+$/, 'La referencia solo admite letras, dígitos, espacios y guiones');

  return z.object({
    valor: regex
      ? valor.refine((v) => regex.test(v), 'El formato no corresponde al esperado por el servicio')
      : valor,
    monto: z
      .number({ error: 'Captura un importe válido' })
      .min(min, `El importe mínimo es ${min.toFixed(2)}`)
      .max(max, `El importe máximo es ${max.toFixed(2)}`)
      .refine((v) => Math.abs(Math.round(v * 100) - v * 100) < 1e-6, 'Máximo 2 decimales'),
  });
}
export type ReferenceForm = z.infer<ReturnType<typeof buildReferenceFormSchema>>;

export const verificationCodeSchema = z.object({
  codigo: z.string().regex(/^\d{6}$/, 'El código tiene 6 dígitos'),
});
export type VerificationCodeForm = z.infer<typeof verificationCodeSchema>;

export interface HistoryFilters {
  estatus: EstatusPago | '';
  fechaDesde: string;
  fechaHasta: string;
}
