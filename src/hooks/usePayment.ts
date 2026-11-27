import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  applyPayment,
  buildOperationBody,
  fetchPaymentDetail,
  outcomeFromPayment,
  requestVerificationCode,
} from '../services/payment.service';
import { usePaymentFlowStore } from '../store/payment-flow.store';
import { useSessionStore } from '../store/session.store';
import { AppError } from '../utils/errors';
import type { PaymentOutcome } from '../models/payment';

function useOperationBody() {
  const user = useSessionStore((s) => s.session?.user ?? null);
  const validation = usePaymentFlowStore((s) => s.validation);
  return () => {
    if (!user || !validation) throw new AppError('validation', 'No hay una operación validada para pagar.');
    return buildOperationBody(user, validation);
  };
}

/** Paso 1: el backend envía un código de 6 dígitos al correo del titular. */
export function useRequestCode() {
  const getBody = useOperationBody();
  const setCodeRequest = usePaymentFlowStore((s) => s.setCodeRequest);
  return useMutation({
    mutationFn: () => requestVerificationCode(getBody()),
    onSuccess: setCodeRequest,
  });
}

/** Paso 2: aplica el pago con el código y la llave de idempotencia de esta operación. */
export function useApplyPayment() {
  const getBody = useOperationBody();
  const { ensureIdempotencyKey, setOutcome, setLastCode } = usePaymentFlowStore.getState();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (codigo: string) => {
      setLastCode(codigo);
      return applyPayment(getBody(), codigo, ensureIdempotencyKey());
    },
    onSuccess: (outcome) => {
      setOutcome(outcome);
      void queryClient.invalidateQueries({ queryKey: ['history'] });
      void queryClient.invalidateQueries({ queryKey: ['balance'] });
    },
  });
}

/**
 * Consulta el estado de un pago pendiente: por folio si existe; si la respuesta original se perdió,
 * reenvía la MISMA solicitud (misma llave), que el backend responde sin volver a cobrar.
 */
export function useCheckPaymentStatus() {
  const getBody = useOperationBody();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (current: PaymentOutcome): Promise<PaymentOutcome> => {
      const upc = current.payment?.upc;
      if (upc) {
        return outcomeFromPayment(await fetchPaymentDetail(upc));
      }
      const { idempotencyKey, lastCode } = usePaymentFlowStore.getState();
      if (!idempotencyKey || !lastCode) {
        throw new AppError('notFound', 'No podemos consultar esta operación desde aquí. Revisa tu historial.');
      }
      return applyPayment(getBody(), lastCode, idempotencyKey);
    },
    onSuccess: (outcome) => {
      usePaymentFlowStore.getState().setOutcome(outcome);
      void queryClient.invalidateQueries({ queryKey: ['history'] });
      void queryClient.invalidateQueries({ queryKey: ['balance'] });
    },
  });
}
