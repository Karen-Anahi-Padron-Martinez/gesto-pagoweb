import { Link, useParams } from 'react-router-dom';
import { useTransaction } from '../hooks/useHistory';
import { Card } from '../components/Card';
import { Loader } from '../components/Loader';
import { ProviderLogo } from '../components/ProviderLogo';
import { ErrorState } from '../components/States';
import { TransactionDetails } from '../components/TransactionDetails';
import { Button } from '../components/Button';
import { errorMessage } from '../utils/errors';
import { resultKindFromEstatus } from '../utils/paymentStatus';

export default function TransactionDetailPage() {
  const { upc } = useParams();
  const transaction = useTransaction(upc);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <Link to="/historial" className="text-sm font-medium text-brand-700 hover:underline">
        ← Volver al historial
      </Link>

      {transaction.isPending && <Loader label="Cargando operación…" />}

      {transaction.isError && (
        <ErrorState
          title="No pudimos mostrar la operación"
          message={errorMessage(transaction.error)}
          onRetry={() => transaction.refetch()}
          retrying={transaction.isFetching}
        />
      )}

      {transaction.isSuccess && (
        <Card
          title={
            <span className="flex items-center gap-3">
              <ProviderLogo name={transaction.data.nombreProducto ?? 'Servicio'} logoUrl={transaction.data.logoUrl} size="sm" />
              {transaction.data.nombreProducto ?? 'Detalle de la operación'}
            </span>
          }
          actions={
            resultKindFromEstatus(transaction.data.estatus) === 'pendiente' && (
              <Button variant="secondary" onClick={() => transaction.refetch()} loading={transaction.isFetching}>
                Actualizar estado
              </Button>
            )
          }
        >
          <TransactionDetails payment={transaction.data} />
        </Card>
      )}
    </div>
  );
}
