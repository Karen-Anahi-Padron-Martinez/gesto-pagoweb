import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Product } from '../models/catalog';
import type { CodeRequest, PaymentOutcome, ValidatedOperation } from '../models/payment';
import { safeLocalStorage, safeSessionStorage } from '../utils/storage';

const LAST_PRODUCT_KEY = 'gp.lastProduct';

interface PaymentFlowState {
  product: Product | null;
  validation: ValidatedOperation | null;
  /** Una llave por operación: reintentos y doble clic reutilizan la misma y el backend no cobra dos veces. */
  idempotencyKey: string | null;
  codeRequest: CodeRequest | null;
  /** Solo en memoria: permite reenviar la misma solicitud si la respuesta se perdió. */
  lastCode: string | null;
  outcome: PaymentOutcome | null;

  selectProduct: (product: Product) => void;
  setValidation: (validation: ValidatedOperation) => void;
  clearValidation: () => void;
  ensureIdempotencyKey: () => string;
  setCodeRequest: (codeRequest: CodeRequest | null) => void;
  setLastCode: (code: string | null) => void;
  setOutcome: (outcome: PaymentOutcome) => void;
  reset: () => void;
}

function newKey(): string {
  return crypto.randomUUID();
}

export const usePaymentFlowStore = create<PaymentFlowState>()(
  persist(
    (set, get) => ({
      product: null,
      validation: null,
      idempotencyKey: null,
      codeRequest: null,
      lastCode: null,
      outcome: null,

      selectProduct: (product) => {
        safeLocalStorage.setItem(LAST_PRODUCT_KEY, JSON.stringify(product));
        set({ product, validation: null, idempotencyKey: null, codeRequest: null, lastCode: null, outcome: null });
      },
      // Una operación nueva o modificada invalida la llave y el código anteriores
      setValidation: (validation) =>
        set({ validation, idempotencyKey: newKey(), codeRequest: null, lastCode: null, outcome: null }),
      clearValidation: () => set({ validation: null, idempotencyKey: null, codeRequest: null, lastCode: null }),
      ensureIdempotencyKey: () => {
        const current = get().idempotencyKey;
        if (current) return current;
        const key = newKey();
        set({ idempotencyKey: key });
        return key;
      },
      setCodeRequest: (codeRequest) => set({ codeRequest }),
      setLastCode: (lastCode) => set({ lastCode }),
      // Tras un resultado final la operación ya no se puede reenviar desde la confirmación
      setOutcome: (outcome) =>
        set(
          outcome.kind === 'pendiente'
            ? { outcome }
            : { outcome, validation: null, idempotencyKey: null, codeRequest: null, lastCode: null },
        ),
      reset: () =>
        set({ product: null, validation: null, idempotencyKey: null, codeRequest: null, lastCode: null, outcome: null }),
    }),
    {
      name: 'gp.paymentFlow',
      storage: createJSONStorage(() => safeSessionStorage),
      partialize: ({ product, validation, idempotencyKey, outcome }) => ({ product, validation, idempotencyKey, outcome }),
    },
  ),
);

/** Último servicio elegido (persistente entre sesiones; no contiene datos del usuario). */
export function readLastProduct(): Product | null {
  const raw = safeLocalStorage.getItem(LAST_PRODUCT_KEY);
  if (typeof raw !== 'string') return null;
  try {
    return JSON.parse(raw) as Product;
  } catch {
    return null;
  }
}
