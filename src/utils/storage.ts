import type { StateStorage } from 'zustand/middleware';

/**
 * Envoltorio de Web Storage que nunca lanza (modo privado, almacenamiento bloqueado o lleno).
 * Sin almacenamiento la app sigue funcionando; solo se pierde la persistencia.
 */
function safe(getStorage: () => Storage): StateStorage {
  return {
    getItem: (name) => {
      try {
        return getStorage().getItem(name);
      } catch {
        return null;
      }
    },
    setItem: (name, value) => {
      try {
        getStorage().setItem(name, value);
      } catch {
        /* sin persistencia */
      }
    },
    removeItem: (name) => {
      try {
        getStorage().removeItem(name);
      } catch {
        /* sin persistencia */
      }
    },
  };
}

export const safeSessionStorage = safe(() => window.sessionStorage);
export const safeLocalStorage = safe(() => window.localStorage);
