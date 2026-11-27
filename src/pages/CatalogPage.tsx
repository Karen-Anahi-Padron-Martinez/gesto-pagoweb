import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCatalog } from '../hooks/useCatalog';
import { usePaymentFlowStore, readLastProduct } from '../store/payment-flow.store';
import type { Product } from '../models/catalog';
import { Input, Select } from '../components/Input';
import { ProviderLogo } from '../components/ProviderLogo';
import { Skeleton } from '../components/Loader';
import { EmptyState, ErrorState } from '../components/States';
import { BalanceCard } from '../components/BalanceCard';
import { Button } from '../components/Button';
import { errorMessage } from '../utils/errors';
import { formatCurrency } from '../utils/format';

const GRID = 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';

function amountLabel(p: Product): string {
  if (p.montoFijo && p.montoMinimo != null) return `Monto fijo ${formatCurrency(p.montoMinimo)}`;
  if (p.montoMinimo != null && p.montoMaximo != null) return `${formatCurrency(p.montoMinimo)} – ${formatCurrency(p.montoMaximo)}`;
  return 'Monto libre';
}

function ProductCard({ product, onSelect }: { product: Product; onSelect: (p: Product) => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="flex h-full w-full flex-col gap-3 rounded-xl bg-white p-4 text-left shadow-sm ring-1 ring-slate-200 transition hover:shadow-md hover:ring-brand-500"
      >
        <div className="flex items-center gap-3">
          <ProviderLogo name={product.nombreServicio || product.nombreProducto} logoUrl={product.logoUrl} />
          <div className="min-w-0">
            <p className="font-semibold break-words text-slate-900">{product.nombreProducto}</p>
            <p className="truncate text-sm text-slate-600">{product.nombreServicio}</p>
          </div>
        </div>
        {product.descripcion && <p className="line-clamp-2 text-sm text-slate-600">{product.descripcion}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-brand-50 px-2 py-0.5 font-medium text-brand-800">{product.categoria}</span>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">
            {product.tipoOperacion === 'RECARGA' ? 'Recarga' : 'Pago de servicio'}
          </span>
        </div>
        <p className="text-xs font-medium text-slate-700">{amountLabel(product)}</p>
      </button>
    </li>
  );
}

function CatalogSkeleton() {
  return (
    <div role="status" aria-label="Cargando catálogo">
      <ul className={GRID}>
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i} className="flex flex-col gap-3 rounded-xl bg-white p-4 ring-1 ring-slate-200">
            <div className="flex items-center gap-3">
              <Skeleton className="size-14" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-1/3" />
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function CatalogPage() {
  const navigate = useNavigate();
  const selectProduct = usePaymentFlowStore((s) => s.selectProduct);
  const [search, setSearch] = useState('');
  const [categoria, setCategoria] = useState('');
  const catalog = useCatalog(search, categoria);
  const [lastProduct] = useState(readLastProduct);

  // Solo se ofrece el último servicio si sigue existiendo en el catálogo vigente
  const lastAvailable = lastProduct && catalog.data?.find((p) => p.idProducto === lastProduct.idProducto);

  const choose = (product: Product) => {
    selectProduct(product);
    navigate('/pagar/referencia', { state: { idProducto: product.idProducto } });
  };

  return (
    <div className="flex flex-col gap-6">
      <BalanceCard />

      <div>
        <h1 className="text-2xl font-bold text-slate-900">Catálogo de servicios</h1>
        <p className="text-sm text-slate-600">Elige el servicio que quieres pagar o recargar.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[2fr_1fr]">
        <Input label="Buscar por nombre" type="search" placeholder="Ej. CFE, Telcel…" value={search} onChange={(e) => setSearch(e.target.value)} maxLength={60} />
        <Select
          label="Categoría"
          placeholder="Todas"
          value={categoria}
          onChange={(e) => setCategoria(e.target.value)}
          options={catalog.categories.map((c) => ({ value: c, label: c }))}
          disabled={!catalog.data}
        />
      </div>

      {lastAvailable && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-brand-50 p-4 ring-1 ring-brand-100">
          <div className="flex items-center gap-3">
            <ProviderLogo name={lastAvailable.nombreProducto} logoUrl={lastAvailable.logoUrl} size="sm" />
            <p className="text-sm text-slate-700">
              Último servicio usado: <span className="font-semibold">{lastAvailable.nombreProducto}</span>
            </p>
          </div>
          <Button variant="secondary" onClick={() => choose(lastAvailable)}>
            Pagar de nuevo
          </Button>
        </div>
      )}

      {catalog.isPending && <CatalogSkeleton />}

      {catalog.isError && (
        <ErrorState message={errorMessage(catalog.error)} onRetry={() => catalog.refetch()} retrying={catalog.isFetching} />
      )}

      {catalog.isSuccess && catalog.data.length === 0 && (
        <EmptyState title="No hay servicios disponibles" message="El catálogo del proveedor aún no tiene productos activos. Intenta más tarde." />
      )}

      {catalog.isSuccess && catalog.data.length > 0 && catalog.total === 0 && (
        <EmptyState
          title="Sin resultados"
          message="Ningún servicio coincide con tu búsqueda."
          action={
            <Button variant="ghost" onClick={() => { setSearch(''); setCategoria(''); }}>
              Limpiar filtros
            </Button>
          }
        />
      )}

      <p className="sr-only" aria-live="polite">
        {catalog.isSuccess ? `${catalog.total} servicios encontrados` : ''}
      </p>

      {catalog.groups.map((group, index) => (
        <section key={group.categoria} aria-labelledby={`categoria-${index}`} className="flex flex-col gap-3">
          <h2 id={`categoria-${index}`} className="text-lg font-semibold text-slate-800">
            {group.categoria} <span className="text-sm font-normal text-slate-500">({group.productos.length})</span>
          </h2>
          <ul className={GRID}>
            {group.productos.map((p) => (
              <ProductCard key={p.idProducto} product={p} onSelect={choose} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
