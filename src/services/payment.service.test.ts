import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '../utils/errors';
import type { Payment, ValidatedOperation } from '../models/payment';
import type { Product } from '../models/catalog';

vi.mock('../api/payments.api', () => ({
  paymentsApi: { apply: vi.fn(), detail: vi.fn(), history: vi.fn(), requestCode: vi.fn(), validateReference: vi.fn() },
}));

const { paymentsApi } = await import('../api/payments.api');
const { applyPayment, buildOperationBody } = await import('./payment.service');

const apply = vi.mocked(paymentsApi.apply);

const body = { curp: 'MEHC920824HDFRMN09', numeroCuenta: '1194486802', idProducto: 9001, idServicio: 501, referencia: '123456789012', monto: 150 };

function payment(estatus: string): Payment {
  return { estatus, upc: 'UPC1', mensaje: null } as Payment;
}

describe('applyPayment: interpretación del resultado', () => {
  beforeEach(() => {
    apply.mockReset();
  });

  it('solo EXITOSO es éxito', async () => {
    apply.mockResolvedValue({ data: payment('EXITOSO'), message: 'ok' });
    expect((await applyPayment(body, '123456', 'k')).kind).toBe('exito');
  });

  it.each(['RECHAZADO', 'REVERSADO'])('%s es rechazo', async (estatus) => {
    apply.mockResolvedValue({ data: payment(estatus), message: null });
    expect((await applyPayment(body, '123456', 'k')).kind).toBe('rechazado');
  });

  it.each(['PENDIENTE', 'TIMEOUT', 'EN_CONCILIACION', 'ESTATUS_NUEVO', 'exitoso'])('%s es pendiente, nunca éxito', async (estatus) => {
    apply.mockResolvedValue({ data: payment(estatus), message: null });
    expect((await applyPayment(body, '123456', 'k')).kind).toBe('pendiente');
  });

  it.each(['timeout', 'network', 'server', 'invalidResponse'] as const)('falla %s: resultado desconocido -> pendiente', async (kind) => {
    apply.mockRejectedValue(new AppError(kind));
    const outcome = await applyPayment(body, '123456', 'k');
    expect(outcome.kind).toBe('pendiente');
    expect(outcome.payment).toBeNull();
  });

  it('503 (proveedor no disponible antes de reservar) es error sin cargo', async () => {
    apply.mockRejectedValue(new AppError('unavailable', undefined, 503));
    const outcome = await applyPayment(body, '123456', 'k');
    expect(outcome.kind).toBe('error');
    expect(outcome.message).toContain('No se realizó ningún cargo');
  });

  it.each(['validation', 'forbidden', 'conflict', 'unauthorized'] as const)('%s se relanza para corregir en la confirmación', async (kind) => {
    apply.mockRejectedValue(new AppError(kind));
    await expect(applyPayment(body, '123456', 'k')).rejects.toMatchObject({ kind });
  });

  it('envía código e idempotencyKey junto con la operación', async () => {
    apply.mockResolvedValue({ data: payment('EXITOSO'), message: null });
    await applyPayment(body, '654321', 'llave-1');
    expect(apply).toHaveBeenCalledWith({ ...body, codigo: '654321', idempotencyKey: 'llave-1' });
  });
});

describe('buildOperationBody', () => {
  const product = { idProducto: 9001, idServicio: 501 } as Product;
  const op: ValidatedOperation = { product, referencia: '123', telefono: null, monto: 10, mensaje: '' };
  const user = { username: 'u', nombre: 'U', numeroCuenta: '1194486802', curp: 'MEHC920824HDFRMN09', rfc: 'MEHC9208243A8' };

  it('prefiere CURP y no envía campos vacíos (el backend rechaza propiedades desconocidas)', () => {
    expect(buildOperationBody(user, op)).toEqual({
      curp: 'MEHC920824HDFRMN09',
      numeroCuenta: '1194486802',
      idProducto: 9001,
      idServicio: 501,
      referencia: '123',
      monto: 10,
    });
  });

  it('usa RFC si no hay CURP', () => {
    expect(buildOperationBody({ ...user, curp: null }, op)).toMatchObject({ rfc: 'MEHC9208243A8' });
  });

  it('sin cuenta o sin identificador no arma la operación', () => {
    expect(() => buildOperationBody({ ...user, numeroCuenta: null }, op)).toThrow(AppError);
    expect(() => buildOperationBody({ ...user, curp: null, rfc: null }, op)).toThrow(AppError);
  });
});
