import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { categoriesOf, fetchCatalog, filterProducts, groupByCategory } from '../services/catalog.service';

export function useCatalog(search: string, categoria: string) {
  const query = useQuery({
    queryKey: ['catalog'],
    queryFn: fetchCatalog,
    staleTime: 5 * 60 * 1000,
  });

  const derived = useMemo(() => {
    const products = query.data ?? [];
    const filtered = filterProducts(products, search, categoria);
    return { categories: categoriesOf(products), groups: groupByCategory(filtered), total: filtered.length };
  }, [query.data, search, categoria]);

  return { ...query, ...derived };
}
