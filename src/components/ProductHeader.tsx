import type { Product } from '../models/catalog';
import { ProviderLogo } from './ProviderLogo';

/** Identifica el servicio elegido (logo + nombre) en referencia y confirmación. */
export function ProductHeader({ product }: { product: Product }) {
  return (
    <div className="flex items-center gap-4">
      <ProviderLogo name={product.nombreServicio || product.nombreProducto} logoUrl={product.logoUrl} size="lg" />
      <div className="min-w-0">
        <p className="text-xs font-semibold tracking-wide text-brand-700 uppercase">{product.categoria}</p>
        <h1 className="text-xl font-bold break-words text-slate-900">{product.nombreProducto}</h1>
        <p className="text-sm text-slate-600">{product.nombreServicio}</p>
      </div>
    </div>
  );
}
