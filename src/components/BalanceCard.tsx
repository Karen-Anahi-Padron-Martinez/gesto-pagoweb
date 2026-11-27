import { useBalance } from '../hooks/useProfile';
import { errorMessage } from '../utils/errors';
import { formatCurrency, formatDateTime, maskTail } from '../utils/format';

/** Saldo disponible en grande; se muestra al entrar (catálogo) y en el perfil. */
export function BalanceCard() {
  const balance = useBalance();

  return (
    <section
      aria-labelledby="saldo-titulo"
      className="rounded-2xl bg-brand-700 p-5 text-white shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 id="saldo-titulo" className="text-sm font-medium text-brand-50">
          Saldo disponible
        </h2>
        <button
          type="button"
          onClick={() => balance.refetch()}
          disabled={balance.isFetching}
          className="min-h-9 rounded-lg bg-white/15 px-3 text-xs font-semibold text-white hover:bg-white/25 disabled:opacity-60"
        >
          {balance.isFetching ? 'Actualizando…' : 'Actualizar'}
        </button>
      </div>

      {balance.isPending ? (
        <div className="mt-3 h-11 w-56 animate-pulse rounded-lg bg-white/20" aria-label="Cargando saldo" />
      ) : balance.isError ? (
        <p role="alert" className="mt-3 text-sm text-brand-50">
          No pudimos consultar tu saldo. {errorMessage(balance.error)}
        </p>
      ) : (
        <>
          <p className="mt-2 text-4xl font-bold tracking-tight tabular-nums sm:text-5xl" aria-live="polite">
            {formatCurrency(balance.data.saldoDisponible)}
          </p>
          <p className="mt-2 text-sm text-brand-50">
            Cuenta {maskTail(balance.data.numeroCuenta)} · Actualizado {formatDateTime(balance.data.fechaConsulta)}
          </p>
        </>
      )}
    </section>
  );
}
