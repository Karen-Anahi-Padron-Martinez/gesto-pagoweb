import { z } from 'zod';
import { request } from './client';
import { loginChallengeSchema, loginResponseSchema, type LoginForm } from '../models/auth';

export const authApi = {
  /** Paso 1: valida la contraseña y envía el código al correo (no devuelve token). */
  login: (body: LoginForm) =>
    request(loginChallengeSchema, { method: 'POST', url: '/api/auth/login', data: body, skipAuthRedirect: true }),

  /** Paso 2: valida el código y devuelve el JWT. */
  verifyLogin: (body: { username: string; codigo: string }) =>
    request(loginResponseSchema, { method: 'POST', url: '/api/auth/login/verificar', data: body, skipAuthRedirect: true }),

  requestRecovery: (body: { identificador: string }) =>
    request(z.null().optional(), { method: 'POST', url: '/api/auth/recuperar/solicitar', data: body, skipAuthRedirect: true }),

  resetPassword: (body: { identificador: string; codigo: string; nuevaPassword: string }) =>
    request(z.null().optional(), { method: 'POST', url: '/api/auth/recuperar/restablecer', data: body, skipAuthRedirect: true }),

  logout: () => request(z.null().optional(), { method: 'POST', url: '/api/auth/logout', skipAuthRedirect: true }),
};
