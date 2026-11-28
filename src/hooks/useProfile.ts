import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { profileApi } from '../api/profile.api';
import type { ProfileForm, ProfileUpdateRequest } from '../models/profile';
import { useSessionStore } from '../store/session.store';
import { cleanText } from '../utils/sanitize';

export const BALANCE_QUERY_KEY = ['balance'] as const;
const PROFILE_QUERY_KEY = ['profile'] as const;

export function useProfile() {
  return useQuery({
    queryKey: PROFILE_QUERY_KEY,
    queryFn: async () => (await profileApi.profile()).data,
    staleTime: 5 * 60 * 1000,
  });
}

/** Saldo de la cuenta del titular; se invalida después de cada pago. */
export function useBalance() {
  return useQuery({
    queryKey: BALANCE_QUERY_KEY,
    queryFn: async () => (await profileApi.balance()).data,
    staleTime: 30 * 1000,
  });
}

function toRequest(form: ProfileForm): ProfileUpdateRequest {
  const { ingresoMensual, empresa, ...rest } = form;
  return {
    ...rest,
    nombre: cleanText(rest.nombre),
    segundoNombre: cleanText(rest.segundoNombre),
    apellidoPaterno: cleanText(rest.apellidoPaterno),
    apellidoMaterno: cleanText(rest.apellidoMaterno),
    correo: rest.correo.trim().toLowerCase(),
    domicilio: {
      ...rest.domicilio,
      calle: cleanText(rest.domicilio.calle),
      numeroExterior: cleanText(rest.domicilio.numeroExterior),
      numeroInterior: cleanText(rest.domicilio.numeroInterior),
      colonia: cleanText(rest.domicilio.colonia),
      municipio: cleanText(rest.domicilio.municipio),
    },
    empresa: cleanText(empresa) || undefined,
    ingresoMensual: ingresoMensual.toFixed(2),
  };
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (form: ProfileForm) => (await profileApi.update(toRequest(form))).data,
    onSuccess: (profile, form) => {
      queryClient.setQueryData(PROFILE_QUERY_KEY, profile);
      // El saludo del encabezado usa el nombre guardado en la sesión
      const { session, setSession } = useSessionStore.getState();
      if (session) {
        setSession({ ...session, user: { ...session.user, nombre: `${cleanText(form.nombre)} ${cleanText(form.apellidoPaterno)}` } });
      }
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (body: { passwordActual: string; nuevaPassword: string }) => profileApi.changePassword(body),
  });
}

export function useStartGoogle2FA() {
  return useMutation({
    mutationFn: async () => (await profileApi.startGoogle2FA()).data,
  });
}

export function useActivateGoogle2FA() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (codigo: string) => profileApi.activateGoogle2FA(codigo),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY });
    },
  });
}

export function useDeactivateGoogle2FA() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { passwordActual: string; codigo: string }) => profileApi.deactivateGoogle2FA(body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY });
    },
  });
}
