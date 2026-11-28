import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { usePaymentFlowStore } from '../store/payment-flow.store';
import { useSessionStore } from '../store/session.store';
import { useApplyPayment, useRequestCode } from '../hooks/usePayment';
import { useProfile } from '../hooks/useProfile';
import { verificationCodeSchema, type ValidatedOperation, type VerificationCodeForm } from '../models/payment';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Card, DetailList } from '../components/Card';
import { Input } from '../components/Input';
import { Modal } from '../components/Modal';
import { ProductHeader } from '../components/ProductHeader';
import { Spinner } from '../components/Loader';
import { errorMessage } from '../utils/errors';
import { formatCurrency, maskTail } from '../utils/format';
import { digitsOnly } from '../utils/sanitize';

export default function PaymentConfirmationPage() {
  const navigate = useNavigate();
  const validation = usePaymentFlowStore((s) => s.validation) as ValidatedOperation;
  const codeRequest = usePaymentFlowStore((s) => s.codeRequest);
  const previousOutcome = usePaymentFlowStore((s) => s.outcome);
  const user = useSessionStore((s) => s.session?.user);
  const profile = useProfile();
  const requestCode = useRequestCode();
  const apply = useApplyPayment();
  const needsGoogleSetup = profile.data?.google2faHabilitado === false || codeRequest?.requiereConfiguracion2fa === true;

  const [accepted, setAccepted] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingCode, setPendingCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<VerificationCodeForm>({ resolver: zodResolver(verificationCodeSchema), defaultValues: { codigo: '' } });

  const { product } = validation;
  const isTopUp = product.tipoOperacion === 'RECARGA';

  const openConfirmation = ({ codigo }: VerificationCodeForm) => {
    setPendingCode(codigo);
    setConfirmOpen(true);
  };

  const pay = () => {
    // Segunda barrera contra doble envío además del botón deshabilitado
    if (!pendingCode || apply.isPending) return;
    apply.mutate(pendingCode, {
      onSuccess: () => navigate('/pagar/resultado', { replace: true }),
      onSettled: () => setConfirmOpen(false),
    });
  };

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <Link to="/pagar/referencia" className="text-sm font-medium text-brand-700 hover:underline">
        ← Modificar datos
      </Link>

      <Card title="Resumen del pago">
        <ProductHeader product={product} />
        <div className="mt-4">
          <DetailList
            items={[
              { label: 'Servicio', value: `${product.nombreProducto} · ${product.nombreServicio}` },
              isTopUp ? { label: 'Teléfono', value: validation.telefono } : { label: 'Referencia', value: validation.referencia },
              { label: 'Validación', value: validation.mensaje },
              { label: 'Cuenta de cargo', value: maskTail(user?.numeroCuenta) },
              { label: 'Importe', value: formatCurrency(validation.monto) },
            ]}
          />
          <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-3">
            <span className="text-base font-semibold text-slate-900">Total</span>
            <span className="text-xl font-bold text-slate-900">{formatCurrency(validation.monto)}</span>
          </div>
        </div>
      </Card>

      {previousOutcome?.kind === 'pendiente' && (
        <Alert tone="warning" title="Ya hay un intento pendiente de confirmación">
          Si vuelves a confirmar se enviará la misma operación y no se cobrará dos veces.{' '}
          <Link to="/pagar/resultado" className="font-semibold underline">
            Ver estado
          </Link>
        </Alert>
      )}

      <Card title="1. Autoriza la operación">
        <label className="flex items-start gap-3 text-sm text-slate-700">
          <input
            type="checkbox"
            className="mt-0.5 size-5 accent-brand-700"
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
            disabled={apply.isPending}
          />
          Confirmo que los datos son correctos y autorizo el cargo de {formatCurrency(validation.monto)} a mi cuenta.
        </label>
        {needsGoogleSetup && !codeRequest?.qrCodeDataUrl && (
          <Button className="mt-4" variant="secondary" disabled={!accepted || apply.isPending} loading={requestCode.isPending} onClick={() => requestCode.mutate()}>
            Mostrar código QR de Google Authenticator
          </Button>
        )}
        <div aria-live="polite" className="mt-4 flex flex-col gap-3">
          {requestCode.isError && <Alert tone="danger">{errorMessage(requestCode.error)}</Alert>}
          {codeRequest?.qrCodeDataUrl ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
              <p className="text-sm font-medium text-slate-800">Escanea el código QR en Google Authenticator:</p>
              <img
                src={codeRequest.qrCodeDataUrl}
                alt="Código QR para Google Authenticator"
                className="size-44 rounded-lg border border-slate-200 bg-white p-2"
              />
              {codeRequest.secreto2fa && (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <code className="rounded bg-white px-2.5 py-1 font-mono text-xs font-semibold tracking-wider text-slate-900 ring-1 ring-slate-200">
                    {codeRequest.secreto2fa}
                  </code>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      void navigator.clipboard.writeText(codeRequest.secreto2fa ?? '').then(() => {
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      });
                    }}
                  >
                    {copied ? 'Copiada' : 'Copiar clave'}
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <Alert tone="info" title="Google Authenticator">
              No enviamos correo para autorizar pagos. Abre tu app Google Authenticator e ingresa el código de 6 dígitos abajo.
            </Alert>
          )}
        </div>
      </Card>

      <Card title="2. Confirma el pago con Google Authenticator">
        <form onSubmit={handleSubmit(openConfirmation)} noValidate className="flex flex-col gap-4">
          <Input
            label="Código de Google Authenticator"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            hint="Ingresa el código temporal de 6 dígitos de tu app Google Authenticator."
            disabled={!accepted || apply.isPending}
            error={errors.codigo?.message}
            {...register('codigo', { setValueAs: (v: string) => digitsOnly(v) })}
          />
          {apply.isError && <Alert tone="danger" title="No se realizó el pago">{errorMessage(apply.error)}</Alert>}
          <Button type="submit" fullWidth disabled={!accepted} loading={apply.isPending}>
            Confirmar pago
          </Button>
        </form>
      </Card>

      <Modal
        open={confirmOpen}
        title="¿Confirmas el pago?"
        onClose={() => setConfirmOpen(false)}
        locked={apply.isPending}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)} disabled={apply.isPending}>
              Cancelar
            </Button>
            <Button onClick={pay} loading={apply.isPending}>
              Pagar {formatCurrency(validation.monto)}
            </Button>
          </>
        }
      >
        {apply.isPending ? (
          <div role="status" className="flex items-center gap-3">
            <Spinner className="size-5 text-brand-700" />
            Procesando con el proveedor. Puede tardar hasta un minuto; no cierres esta ventana.
          </div>
        ) : (
          <p>
            Se cargarán <strong>{formatCurrency(validation.monto)}</strong> a tu cuenta por{' '}
            <strong>{product.nombreProducto}</strong> ({isTopUp ? validation.telefono : validation.referencia}).
          </p>
        )}
      </Modal>
    </div>
  );
}
