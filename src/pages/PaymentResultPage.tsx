import { useEffect, useRef } from 'react';
import { usePaymentFlowStore } from '../store/payment-flow.store';
import { useCheckPaymentStatus } from '../hooks/usePayment';
import type { PaymentOutcome, ResultKind } from '../models/payment';
import { Alert } from '../components/Alert';
import { Button, ButtonLink } from '../components/Button';
import { Card } from '../components/Card';
import { ProviderLogo } from '../components/ProviderLogo';
import { TransactionDetails } from '../components/TransactionDetails';
import { errorMessage } from '../utils/errors';

const VIEW: Record<ResultKind, { title: string; classes: string }> = {
  exito: { title: 'Pago exitoso', classes: 'bg-green-50 text-green-900 ring-green-600/30' },
  rechazado: { title: 'Pago rechazado', classes: 'bg-red-50 text-red-900 ring-red-600/30' },
  pendiente: { title: 'Pendiente de confirmación', classes: 'bg-amber-50 text-amber-900 ring-amber-600/30' },
  error: { title: 'No se pudo procesar el pago', classes: 'bg-slate-100 text-slate-900 ring-slate-400/40' },
};

const HELP: Record<ResultKind, string> = {
  exito: 'El proveedor confirmó la operación.',
  rechazado: 'El servicio rechazó la operación. No se realizó el cargo; el saldo reservado se liberó.',
  pendiente: 'El servicio aún no confirma la operación. No la repitas: consulta su estado en unos minutos o revisa tu historial.',
  error: 'Ocurrió una falla técnica antes de enviar la operación al proveedor.',
};

export default function PaymentResultPage() {
  const outcome = usePaymentFlowStore((s) => s.outcome) as PaymentOutcome;
  const product = usePaymentFlowStore((s) => s.product);
  const check = useCheckPaymentStatus();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const view = VIEW[outcome.kind];
  const serviceName = outcome.payment?.nombreProducto ?? product?.nombreProducto ?? outcome.payment?.nombreServicio ?? product?.nombreServicio ?? 'Servicio';
  const logoUrl = outcome.payment?.logoUrl ?? product?.logoUrl;

  // Lleva el foco al resultado para que los lectores de pantalla lo anuncien
  useEffect(() => headingRef.current?.focus(), [outcome.kind]);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div className={`flex flex-col items-center gap-2 rounded-2xl p-6 text-center ring-1 ${view.classes}`}>
        <ProviderLogo name={serviceName} logoUrl={logoUrl} size="lg" />
        <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold focus:outline-none">
          {view.title}
        </h1>
        {serviceName !== 'Servicio' && <p className="text-sm font-semibold">{serviceName}</p>}
        <p className="text-sm">{outcome.message || HELP[outcome.kind]}</p>
        {outcome.message && <p className="text-xs opacity-80">{HELP[outcome.kind]}</p>}
        {outcome.payment?.upc && (
          <p className="mt-2 rounded-lg bg-white/70 px-3 py-1 text-sm">
            Folio: <span className="font-mono font-semibold">{outcome.payment.upc}</span>
          </p>
        )}
      </div>

      {outcome.kind === 'pendiente' && (
        <div className="flex flex-col gap-3">
          <Button variant="secondary" onClick={() => check.mutate(outcome)} loading={check.isPending}>
            Consultar estado
          </Button>
          {check.isError && <Alert tone="danger">{errorMessage(check.error)}</Alert>}
          {check.isSuccess && check.data.kind === 'pendiente' && (
            <Alert tone="warning">El servicio sigue sin confirmar la operación. Intenta de nuevo en unos minutos.</Alert>
          )}
        </div>
      )}

      {(outcome.kind === 'exito' || outcome.kind === 'rechazado') && (
        <Alert tone="info">
          Enviamos una copia de este comprobante a tu correo electrónico registrado.
        </Alert>
      )}

      {outcome.payment && (
        <Card
          title={
            <span className="flex items-center gap-3">
              <ProviderLogo name={serviceName} logoUrl={logoUrl} size="sm" />
              Detalle de la operación
            </span>
          }
        >
          <TransactionDetails
            payment={outcome.payment}
            serviceName={serviceName}
            legend={outcome.payment.leyenda ?? product?.descripcion}
          />
        </Card>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        {outcome.kind === 'error' && product && (
          <ButtonLink to="/pagar/referencia" className="flex-1">
            Intentar de nuevo
          </ButtonLink>
        )}
        <ButtonLink to="/historial" variant="secondary" className="flex-1">
          Ver historial
        </ButtonLink>
        <ButtonLink to="/catalogo" variant={outcome.kind === 'error' ? 'secondary' : 'primary'} className="flex-1">
          Nuevo pago
        </ButtonLink>
      </div>
    </div>
  );
}
