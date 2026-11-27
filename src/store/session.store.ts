import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Session } from '../models/auth';
import { safeSessionStorage } from '../utils/storage';

export type SessionEndReason = 'expired' | 'logout' | null;

interface SessionState {
  session: Session | null;
  endReason: SessionEndReason;
  setSession: (session: Session) => void;
  clearSession: (reason: Exclude<SessionEndReason, null>) => void;
}

let expiryTimer: ReturnType<typeof setTimeout> | undefined;

function scheduleExpiry(session: Session | null) {
  clearTimeout(expiryTimer);
  if (!session) return;
  const ms = session.expiresAt - Date.now();
  // setTimeout no admite más de ~24.8 días; los JWT de este backend duran minutos
  expiryTimer = setTimeout(() => useSessionStore.getState().clearSession('expired'), Math.max(0, Math.min(ms, 2 ** 31 - 1)));
}

/**
 * Sesión del usuario. El token vive en memoria y se respalda en sessionStorage (se borra al cerrar la
 * pestaña) junto con su expiración. Nunca se guarda la contraseña.
 */
export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      session: null,
      endReason: null,
      setSession: (session) => {
        set({ session, endReason: null });
        scheduleExpiry(session);
      },
      clearSession: (reason) => {
        set({ session: null, endReason: reason });
        scheduleExpiry(null);
      },
    }),
    {
      name: 'gp.session',
      storage: createJSONStorage(() => safeSessionStorage),
      partialize: (state) => ({ session: state.session }),
      onRehydrateStorage: () => (state) => {
        if (!state?.session) return;
        if (state.session.expiresAt <= Date.now()) {
          state.clearSession('expired');
        } else {
          scheduleExpiry(state.session);
        }
      },
    },
  ),
);

/** Lectura síncrona para el interceptor de Axios. */
export function getAccessToken(): string | null {
  const session = useSessionStore.getState().session;
  return session && session.expiresAt > Date.now() ? session.token : null;
}
