import { z } from 'zod';
import { request } from './client';
import { balanceSchema, profileSchema, type ProfileUpdateRequest } from '../models/profile';

/** Datos del titular del token; el backend nunca toma el titular del body. */
export const profileApi = {
  profile: () => request(profileSchema, { method: 'POST', url: '/api/perfil' }),

  update: (body: ProfileUpdateRequest) => request(profileSchema, { method: 'POST', url: '/api/perfil/actualizar', data: body }),

  balance: () => request(balanceSchema, { method: 'POST', url: '/api/perfil/saldo' }),

  changePassword: (body: { passwordActual: string; nuevaPassword: string }) =>
    request(z.null().optional(), { method: 'POST', url: '/api/perfil/password', data: body }),
};
