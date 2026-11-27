import { useMutation } from '@tanstack/react-query';
import { validateReference } from '../services/payment.service';
import type { Product } from '../models/catalog';
import type { ReferenceForm } from '../models/payment';

export function useValidateReference(product: Product | null) {
  return useMutation({
    mutationFn: (form: ReferenceForm) => {
      if (!product) throw new Error('Sin servicio seleccionado');
      return validateReference(product, form);
    },
  });
}
