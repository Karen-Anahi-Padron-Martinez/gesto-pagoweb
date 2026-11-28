import { z } from 'zod';
import { request } from './client';
import { balanceSchema, google2faSetupSchema, profileSchema, type ProfileUpdateRequest } from '../models/profile';

/** Datos del titular del token; el backend nunca toma el titular del body. */
export const profileApi = {
  profile: () => request(profileSchema, { method: 'POST', url: '/api/perfil' }),

  update: (body: ProfileUpdateRequest) => request(profileSchema, { method: 'POST', url: '/api/perfil/actualizar', data: body }),

  balance: () => request(balanceSchema, { method: 'POST', url: '/api/perfil/saldo' }),

  changePassword: (body: { passwordActual: string; nuevaPassword: string }) =>
    request(z.null().optional(), { method: 'POST', url: '/api/perfil/password', data: body }),

  startGoogle2FA: () => request(google2faSetupSchema, { method: 'POST', url: '/api/perfil/2fa/iniciar' }),

  activateGoogle2FA: (codigo: string) =>
    request(z.null().optional(), { method: 'POST', url: '/api/perfil/2fa/activar', data: { codigo } }),

  deactivateGoogle2FA: (body: { passwordActual: string; codigo: string }) =>
    request(z.null().optional(), { method: 'POST', url: '/api/perfil/2fa/desactivar', data: body }),
};
