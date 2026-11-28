import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { fetchColonias, fetchMunicipalities, fetchOnboardingCatalogs, fetchPostalCode, registerClient } from '../services/register.service';
import type { OnboardingCatalogs, PostalCodeInfo, RegisterForm } from '../models/register';
import { digitsOnly } from '../utils/sanitize';

export function useOnboardingCatalogs() {
  return useQuery({
    queryKey: ['onboarding-catalogs'],
    queryFn: fetchOnboardingCatalogs,
    staleTime: 60 * 60 * 1000,
  });
}

export function useRegister() {
  return useMutation({ mutationFn: (form: RegisterForm) => registerClient(form) });
}

export function useMunicipalities(estado: string | undefined) {
  const code = (estado ?? '').trim();
  return useQuery({
    queryKey: ['municipalities', code],
    queryFn: () => fetchMunicipalities(code),
    enabled: code.length > 0,
    staleTime: 60 * 60 * 1000,
    retry: false,
  });
}

export function useColonias(estado: string | undefined, municipio: string | undefined) {
  const est = (estado ?? '').trim();
  const mun = (municipio ?? '').trim();
  return useQuery({
    queryKey: ['colonias', est, mun],
    queryFn: () => fetchColonias(est, mun),
    enabled: est.length > 0 && mun.length > 0,
    staleTime: 60 * 60 * 1000,
    retry: false,
  });
}

export function mergeUniqueOptions(primary: string[], secondary: string[] = []): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of [...primary, ...secondary]) {
    const key = item.trim().toLowerCase();
    if (key && !seen.has(key)) {
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}

/**
 * Consulta GET /api/catalogos/codigo-postal?cp=XXXXX cuando hay un CP de 5 dígitos:
 * rellena estado, municipio y país solo cuando el CP cambia respecto al ya aplicado,
 * y expone las colonias disponibles para el desplegable.
 */
export function usePostalCodeAutofill({
  postalCode,
  catalogs,
  initialPostalCode = '',
  onApply,
}: {
  postalCode: string | undefined;
  catalogs: OnboardingCatalogs | undefined;
  initialPostalCode?: string;
  onApply: (info: PostalCodeInfo) => void;
}) {
  const cp = digitsOnly(postalCode ?? '');
  const appliedRef = useRef(digitsOnly(initialPostalCode));
  const onApplyRef = useRef(onApply);
  onApplyRef.current = onApply;
  const [lastAutofilledCp, setLastAutofilledCp] = useState<string | null>(null);

  useEffect(() => {
    if (cp.length < 5) {
      appliedRef.current = '';
      setLastAutofilledCp(null);
    }
  }, [cp]);

  const isValidCp = /^\d{5}$/.test(cp);
  const shouldApply = isValidCp && cp !== appliedRef.current;

  const query = useQuery({
    queryKey: ['postal-code', cp],
    queryFn: () => fetchPostalCode(cp),
    enabled: isValidCp,
    staleTime: 30 * 60 * 1000,
    retry: false,
  });

  useEffect(() => {
    if (!shouldApply || !catalogs || !query.data || query.data.codigoPostal !== cp) return;
    appliedRef.current = cp;
    setLastAutofilledCp(cp);
    onApplyRef.current(query.data);
  }, [shouldApply, catalogs, query.data, cp]);

  const hint = shouldApply && query.isFetching
    ? 'Buscando estado, municipio y país…'
    : shouldApply && query.isError
      ? 'Código postal no encontrado; captura estado, municipio y país manualmente.'
      : lastAutofilledCp === cp && cp.length === 5
        ? 'Estado, municipio y país completados automáticamente.'
        : undefined;

  return {
    hint,
    colonias: query.data?.codigoPostal === cp ? query.data.colonias : [],
    isLoading: shouldApply && query.isFetching,
  };
}
