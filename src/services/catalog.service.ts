import { catalogApi } from '../api/catalog.api';
import type { Product, ProductGroup } from '../models/catalog';

export async function fetchCatalog(): Promise<Product[]> {
  return (await catalogApi.list()).data;
}

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function filterProducts(products: Product[], search: string, categoria: string): Product[] {
  const term = normalize(search.trim());
  return products.filter(
    (p) =>
      (!categoria || p.categoria === categoria) &&
      (!term || normalize(`${p.nombreProducto} ${p.nombreServicio}`).includes(term)),
  );
}

export function groupByCategory(products: Product[]): ProductGroup[] {
  const groups = new Map<string, Product[]>();
  for (const product of products) {
    groups.set(product.categoria, [...(groups.get(product.categoria) ?? []), product]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b, 'es'))
    .map(([categoria, productos]) => ({ categoria, productos }));
}

export function categoriesOf(products: Product[]): string[] {
  return [...new Set(products.map((p) => p.categoria))].sort((a, b) => a.localeCompare(b, 'es'));
}
