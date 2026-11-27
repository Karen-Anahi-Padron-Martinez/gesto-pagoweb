import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fetchHistory, fetchPaymentDetail } from '../services/payment.service';
import type { HistoryFilters } from '../models/payment';

export function useHistory(filters: HistoryFilters, page: number) {
  return useQuery({
    queryKey: ['history', filters, page],
    queryFn: () => fetchHistory(filters, page),
    placeholderData: keepPreviousData,
  });
}

export function useTransaction(upc: string | undefined) {
  return useQuery({
    queryKey: ['payment', upc],
    queryFn: () => fetchPaymentDetail(upc as string),
    enabled: Boolean(upc),
  });
}
