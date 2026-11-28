import { request } from './client';
import {
  availabilitySchema,
  municipalitiesSchema,
  onboardingCatalogsSchema,
  postalCodeInfoSchema,
  registerResponseSchema,
  type RegisterRequest,
} from '../models/register';

/** Alta de clientes y catálogos de onboarding (todos públicos en el backend). */
export const clientsApi = {
  register: (body: RegisterRequest) =>
    request(registerResponseSchema, { method: 'POST', url: '/api/clientes', data: body }),

  checkAvailability: (body: { correo?: string; username?: string }) =>
    request(availabilitySchema, {
      method: 'POST',
      url: '/api/clientes/validar',
      data: body,
      skipAuthRedirect: true,
    }),

  onboardingCatalogs: () => request(onboardingCatalogsSchema, { method: 'GET', url: '/api/catalogos' }),

  postalCode: (cp: string) =>
    request(postalCodeInfoSchema, {
      method: 'GET',
      url: '/api/catalogos/codigo-postal',
      params: { cp },
      skipAuthRedirect: true,
    }),

  municipalities: (estado: string) =>
    request(municipalitiesSchema, {
      method: 'GET',
      url: '/api/catalogos/municipios',
      params: { estado },
      skipAuthRedirect: true,
    }),

  colonias: (estado: string, municipio: string) =>
    request(municipalitiesSchema, {
      method: 'GET',
      url: '/api/catalogos/colonias',
      params: { estado, municipio },
      skipAuthRedirect: true,
    }),
};
