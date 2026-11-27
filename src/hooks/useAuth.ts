import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as authService from '../services/auth.service';
import { useSessionStore } from '../store/session.store';
import { usePaymentFlowStore } from '../store/payment-flow.store';
import type { LoginForm } from '../models/auth';

export function useAuth() {
  const session = useSessionStore((s) => s.session);
  const endReason = useSessionStore((s) => s.endReason);
  const setSession = useSessionStore((s) => s.setSession);
  const clearSession = useSessionStore((s) => s.clearSession);
  const resetFlow = usePaymentFlowStore((s) => s.reset);
  const queryClient = useQueryClient();

  /** Paso 1: contraseña → código al correo. */
  const loginMutation = useMutation({
    mutationFn: (form: LoginForm) => authService.startLogin(form),
  });

  /** Paso 2: código → sesión. */
  const verifyMutation = useMutation({
    mutationFn: ({ username, codigo }: { username: string; codigo: string }) => authService.verifyLogin(username, codigo),
    onSuccess: (newSession) => {
      // Datos de otro usuario no deben sobrevivir a un cambio de sesión
      queryClient.clear();
      resetFlow();
      setSession(newSession);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: authService.logout,
    onSettled: () => {
      clearSession('logout');
      resetFlow();
      queryClient.clear();
    },
  });

  return {
    session,
    user: session?.user ?? null,
    isAuthenticated: Boolean(session),
    endReason,
    login: loginMutation,
    verifyLogin: verifyMutation,
    logout: logoutMutation,
  };
}

export function usePasswordRecovery() {
  const request = useMutation({ mutationFn: (identificador: string) => authService.requestPasswordRecovery(identificador) });
  const reset = useMutation({
    mutationFn: (v: { identificador: string; codigo: string; nuevaPassword: string }) =>
      authService.resetPassword(v.identificador, v.codigo, v.nuevaPassword),
  });
  return { request, reset };
}
