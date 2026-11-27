import { authApi } from '../api/auth.api';
import type { LoginChallenge, LoginForm, Session } from '../models/auth';
import { AppError } from '../utils/errors';

/** Paso 1 del login: si la contraseña es correcta, el backend envía un código al correo. */
export async function startLogin(form: LoginForm): Promise<LoginChallenge> {
  const { data } = await authApi.login({ username: form.username.trim(), password: form.password });
  if (!data.requiereCodigo) {
    throw new AppError('invalidResponse');
  }
  return data;
}

/** Paso 2 del login: el código correcto abre la sesión. */
export async function verifyLogin(username: string, codigo: string): Promise<Session> {
  const { data } = await authApi.verifyLogin({ username, codigo });
  if (!data.autenticado) {
    throw new AppError('validation', data.mensaje ?? 'No pudimos verificar el código');
  }
  const expiresAt = Date.parse(data.expiraEn);
  if (!Number.isFinite(expiresAt)) {
    throw new AppError('invalidResponse');
  }
  return {
    token: data.accessToken,
    expiresAt,
    user: {
      username: data.username,
      nombre: data.clienteNombreCompleto ?? data.username,
      numeroCuenta: data.numeroCuenta && data.numeroCuenta !== 'N/A' ? data.numeroCuenta : null,
      curp: data.curp ?? null,
      rfc: data.rfc ?? null,
    },
  };
}

export async function requestPasswordRecovery(identificador: string): Promise<void> {
  await authApi.requestRecovery({ identificador: identificador.trim() });
}

export async function resetPassword(identificador: string, codigo: string, nuevaPassword: string): Promise<void> {
  await authApi.resetPassword({ identificador: identificador.trim(), codigo, nuevaPassword });
}

/** Invalida la sesión en el backend; la sesión local se limpia aunque la llamada falle. */
export async function logout(): Promise<void> {
  try {
    await authApi.logout();
  } catch {
    // El token puede haber vencido ya; no impide cerrar la sesión local
  }
}
