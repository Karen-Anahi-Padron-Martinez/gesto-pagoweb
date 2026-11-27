import { describe, expect, it } from 'vitest';
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';
import { toAppError } from './errors';
import { safeInternalPath } from './sanitize';

function httpError(status: number, data: unknown = {}): AxiosError {
  const config = { headers: new AxiosHeaders() };
  const response = { status, data, statusText: '', headers: {}, config } as AxiosResponse;
  return new AxiosError('fail', 'ERR', config, {}, response);
}

describe('toAppError', () => {
  it.each([
    [400, 'validation'],
    [401, 'unauthorized'],
    [403, 'forbidden'],
    [404, 'notFound'],
    [409, 'conflict'],
    [422, 'unprocessable'],
    [500, 'server'],
    [502, 'server'],
    [503, 'unavailable'],
    [504, 'timeout'],
  ])('HTTP %i -> %s', (status, kind) => {
    expect(toAppError(httpError(status)).kind).toBe(kind);
  });

  it('timeout de Axios', () => {
    expect(toAppError(new AxiosError('t', AxiosError.ECONNABORTED)).kind).toBe('timeout');
  });

  it('sin respuesta es error de red', () => {
    expect(toAppError(new AxiosError('n', AxiosError.ERR_NETWORK)).kind).toBe('network');
  });

  it('muestra el mensaje de negocio del backend y vuelve legibles los de Bean Validation', () => {
    const e = toAppError(httpError(400, { codigo: 1, mensaje: 'Datos no válidos: {laboral.ingresoMensual=El ingreso es inválido, curp=CURP inválida}' }));
    expect(e.message).toBe('Datos no válidos: El ingreso es inválido; CURP inválida');
  });

  it('nunca muestra el detalle de un 5xx', () => {
    const e = toAppError(httpError(500, { codigo: 99, mensaje: 'NullPointerException en PagoService' }));
    expect(e.message).not.toContain('NullPointer');
  });
});

describe('safeInternalPath', () => {
  it.each(['//evil.com', '/\\evil.com', 'https://evil.com', 'javascript:alert(1)', 42, undefined])('rechaza %s', (value) => {
    expect(safeInternalPath(value)).toBe('/catalogo');
  });

  it('acepta rutas internas', () => {
    expect(safeInternalPath('/historial')).toBe('/historial');
  });
});
