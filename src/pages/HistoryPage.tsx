import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useHistory } from '../hooks/useHistory';
import { ESTATUS_PAGO, type EstatusPago, type HistoryFilters, type Payment } from '../models/payment';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Input, Select } from '../components/Input';
import { ProviderLogo } from '../components/ProviderLogo';
import { Skeleton } from '../components/Loader';
import { EmptyState, ErrorState } from '../components/States';
import { StatusBadge } from '../components/StatusBadge';
import { errorMessage } from '../utils/errors';
import { formatCurrency, formatDateTime } from '../utils/format';
import { statusMeta } from '../utils/paymentStatus';

const EMPTY_FILTERS: HistoryFilters = { estatus: '', fechaDesde: '', fechaHasta: '' };

const serviceName = (p: Payment) => p.nombreProducto ?? p.nombreServicio ?? 'Servicio';

function DetailLink({ payment, children, className = '' }: { payment: Payment; children: React.ReactNode; className?: string }) {
  if (!payment.upc) return <span className={className}>{children}</span>;
  return (
    <Link to={`/historial/${encodeURIComponent(payment.upc)}`} className={`hover:underline ${className}`}>
      {children}
    </Link>
  );
}

function HistorySkeleton() {
  return (
    <ul role="status" aria-label="Cargando historial" className="flex flex-col gap-2">
      {Array.from({ length: 5 }, (_, i) => (
        <li key={i} className="flex items-center gap-3 rounded-xl bg-white p-4 ring-1 ring-slate-200">
          <Skeleton className="size-10" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-5 w-20" />
        </li>
      ))}
    </ul>
  );
}

export default function HistoryPage() {
  const [draft, setDraft] = useState<HistoryFilters>(EMPTY_FILTERS);
  const [filters, setFilters] = useState<HistoryFilters>(EMPTY_FILTERS);
  const [page, setPage] = useState(0);
  const [filterError, setFilterError] = useState<string | null>(null);
  const history = useHistory(filters, page);

  const applyFilters = (event: FormEvent) => {
    event.preventDefault();
    if (draft.fechaDesde && draft.fechaHasta && draft.fechaDesde > draft.fechaHasta) {
      setFilterError('La fecha inicial no puede ser posterior a la final.');
      return;
    }
    setFilterError(null);
    setFilters(draft);
    setPage(0);
  };

  const clearFilters = () => {
    setDraft(EMPTY_FILTERS);
    setFilters(EMPTY_FILTERS);
    setFilterError(null);
    setPage(0);
  };

  const data = history.data;
  const hasFilters = Boolean(filters.estatus || filters.fechaDesde || filters.fechaHasta);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Historial de pagos</h1>
        <p className="text-sm text-slate-600">Tus pagos y recargas, del más reciente al más antiguo.</p>
      </div>

      <form onSubmit={applyFilters} className="grid grid-cols-1 gap-4 rounded-xl bg-white p-4 ring-1 ring-slate-200 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
        <Select
          label="Estado"
          placeholder="Todos"
          value={draft.estatus}
          onChange={(e) => setDraft({ ...draft, estatus: e.target.value as EstatusPago | '' })}
          options={ESTATUS_PAGO.map((s) => ({ value: s, label: statusMeta(s).label }))}
        />
        <Input label="Desde" type="date" value={draft.fechaDesde} max={draft.fechaHasta || undefined} onChange={(e) => setDraft({ ...draft, fechaDesde: e.target.value })} />
        <Input label="Hasta" type="date" value={draft.fechaHasta} min={draft.fechaDesde || undefined} onChange={(e) => setDraft({ ...draft, fechaHasta: e.target.value })} />
        <div className="flex gap-2">
          <Button type="submit" className="flex-1">
            Filtrar
          </Button>
          <Button variant="ghost" onClick={clearFilters}>
            Limpiar
          </Button>
        </div>
        {filterError && (
          <div className="sm:col-span-2 lg:col-span-4">
            <Alert tone="danger">{filterError}</Alert>
          </div>
        )}
      </form>

      {history.isPending && <HistorySkeleton />}

      {history.isError && <ErrorState message={errorMessage(history.error)} onRetry={() => history.refetch()} retrying={history.isFetching} />}

      {data && data.contenido.length === 0 && (
        <EmptyState
          title={hasFilters ? 'Sin resultados' : 'Aún no tienes operaciones'}
          message={hasFilters ? 'No hay operaciones con esos filtros.' : 'Cuando pagues un servicio aparecerá aquí.'}
          action={hasFilters ? <Button variant="ghost" onClick={clearFilters}>Limpiar filtros</Button> : undefined}
        />
      )}

      {data && data.contenido.length > 0 && (
        <div aria-busy={history.isFetching} className={history.isFetching ? 'opacity-60 transition-opacity' : ''}>
          {/* Móvil: tarjetas */}
          <ul className="flex flex-col gap-2 md:hidden">
            {data.contenido.map((p, i) => (
              <li key={p.upc ?? i} className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
                <div className="flex items-start gap-3">
                  <ProviderLogo name={serviceName(p)} logoUrl={p.logoUrl} size="sm" />
                  <div className="min-w-0 flex-1">
                    <DetailLink payment={p} className="font-semibold text-slate-900">
                      {serviceName(p)}
                    </DetailLink>
                    <p className="text-xs text-slate-500">{formatDateTime(p.fechaCreacion)}</p>
                    <p className="truncate text-xs text-slate-500">Ref. {p.referencia ?? p.telefono ?? '—'}</p>
                    <p className="truncate text-xs text-slate-500">Folio {p.upc ?? '—'}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="font-semibold text-slate-900">{formatCurrency(p.monto)}</span>
                    <StatusBadge estatus={p.estatus} />
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {/* Escritorio: tabla */}
          <div className="hidden overflow-x-auto rounded-xl bg-white ring-1 ring-slate-200 md:block">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <caption className="sr-only">Historial de operaciones</caption>
              <thead className="bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-600 uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3">Servicio</th>
                  <th scope="col" className="px-4 py-3">Fecha</th>
                  <th scope="col" className="px-4 py-3">Referencia</th>
                  <th scope="col" className="px-4 py-3 text-right">Importe</th>
                  <th scope="col" className="px-4 py-3">Folio</th>
                  <th scope="col" className="px-4 py-3">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.contenido.map((p, i) => (
                  <tr key={p.upc ?? i} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <ProviderLogo name={serviceName(p)} logoUrl={p.logoUrl} size="sm" />
                        <DetailLink payment={p} className="font-medium text-slate-900">
                          {serviceName(p)}
                        </DetailLink>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600">{formatDateTime(p.fechaCreacion)}</td>
                    <td className="px-4 py-3 text-slate-600">{p.referencia ?? p.telefono ?? '—'}</td>
                    <td className="px-4 py-3 text-right font-semibold whitespace-nowrap">{formatCurrency(p.monto)}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{p.upc ?? '—'}</td>
                    <td className="px-4 py-3">
                      <StatusBadge estatus={p.estatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <nav aria-label="Paginación" className="mt-4 flex items-center justify-between gap-2">
            <Button variant="secondary" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={data.primera || history.isFetching}>
              Anterior
            </Button>
            <p className="text-sm text-slate-600" aria-live="polite">
              Página {data.paginaActual + 1} de {Math.max(1, data.totalPaginas)} · {data.totalElementos} operaciones
            </p>
            <Button variant="secondary" onClick={() => setPage((p) => p + 1)} disabled={data.ultima || history.isFetching}>
              Siguiente
            </Button>
          </nav>
        </div>
      )}
    </div>
  );
}
