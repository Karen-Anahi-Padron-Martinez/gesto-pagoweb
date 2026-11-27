import type { ResultKind } from '../models/payment';

export type Tone = 'success' | 'danger' | 'warning' | 'neutral';

interface StatusMeta {
  label: string;
  tone: Tone;
}

const STATUS_META: Record<string, StatusMeta> = {
  EXITOSO: { label: 'Exitoso', tone: 'success' },
  RECHAZADO: { label: 'Rechazado', tone: 'danger' },
  REVERSADO: { label: 'Reversado', tone: 'danger' },
  PENDIENTE: { label: 'Pendiente', tone: 'warning' },
  TIMEOUT: { label: 'Sin confirmar', tone: 'warning' },
  EN_CONCILIACION: { label: 'En revisión', tone: 'warning' },
};

export function statusMeta(estatus: string): StatusMeta {
  return STATUS_META[estatus] ?? { label: 'Pendiente de confirmación', tone: 'warning' };
}

/**
 * Solo EXITOSO cuenta como éxito. Cualquier otro estatus, incluido uno desconocido, se trata como
 * pendiente salvo los rechazos explícitos: nunca se muestra éxito sin confirmación del servicio.
 */
export function resultKindFromEstatus(estatus: string): ResultKind {
  if (estatus === 'EXITOSO') return 'exito';
  if (estatus === 'RECHAZADO' || estatus === 'REVERSADO') return 'rechazado';
  return 'pendiente';
}
