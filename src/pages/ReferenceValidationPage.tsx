import { useEffect, useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { usePaymentFlowStore } from '../store/payment-flow.store';
import { useValidateReference } from '../hooks/useValidateReference';
import { buildReferenceFormSchema, type ReferenceForm } from '../models/payment';
import type { Product } from '../models/catalog';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Card, DetailList } from '../components/Card';
import { Input } from '../components/Input';
import { ProductHeader } from '../components/ProductHeader';
import { ReferenceHelp } from '../components/ReferenceHelp';
import { errorMessage } from '../utils/errors';
import { formatCurrency } from '../utils/format';
import { digitsOnly } from '../utils/sanitize';

function amountHint(p: Product): string {
  if (p.montoFijo) return 'Monto fijo del producto: no se puede modificar.';
  if (p.montoMinimo != null && p.montoMaximo != null) {
    return `Entre ${formatCurrency(p.montoMinimo)} y ${formatCurrency(p.montoMaximo)}.`;
  }
  return 'Captura el importe a pagar.';
}

export default function ReferenceValidationPage() {
  const navigate = useNavigate();
  const product = usePaymentFlowStore((s) => s.product) as Product;
  const validation = usePaymentFlowStore((s) => s.validation);
  const setValidation = usePaymentFlowStore((s) => s.setValidation);
  const clearValidation = usePaymentFlowStore((s) => s.clearValidation);
  const validate = useValidateReference(product);

  const isTopUp = product.tipoOperacion === 'RECARGA';
  const schema = useMemo(() => buildReferenceFormSchema(product), [product]);
  const previous = validation?.product.idProducto === product.idProducto ? validation : null;

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ReferenceForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      valor: previous?.telefono ?? previous?.referencia ?? '',
      // Con monto fijo siempre se usa el del producto, aunque haya una validación anterior
      monto: product.montoFijo && product.montoMinimo != null ? product.montoMinimo : (previous?.monto ?? Number.NaN),
    },
  });

  // Cualquier cambio después de validar obliga a validar de nuevo
  const [valor, monto] = useWatch({ control, name: ['valor', 'monto'] });
  const current = validation && (validation.telefono ?? validation.referencia) === valor?.trim() && validation.monto === monto;
  const resetValidation = validate.reset;
  useEffect(() => {
    if (validation && !current) {
      clearValidation();
      resetValidation();
    }
  }, [validation, current, clearValidation, resetValidation]);

  const onSubmit = (form: ReferenceForm) =>
    validate.mutate(form, {
      onSuccess: ({ operation }) => {
        if (operation) setValidation(operation);
      },
    });

  const result = validate.data?.result;
  const showValid = Boolean(validation && current);
  const showInvalid = !showValid && result && !result.valida;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <Link to="/catalogo" className="text-sm font-medium text-brand-700 hover:underline">
        ← Cambiar de servicio
      </Link>

      <Card>
        <ProductHeader product={product} />
        {product.descripcion && <p className="mt-3 text-sm text-slate-600">{product.descripcion}</p>}
      </Card>

      <Card title={isTopUp ? 'Número a recargar' : 'Referencia de pago'}>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          {!isTopUp && <ReferenceHelp key={product.idProducto} imageUrl={product.imagenAyudaUrl} serviceName={product.nombreServicio || product.nombreProducto} />}
          {isTopUp ? (
            <Input
              label="Teléfono celular"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              autoComplete="off"
              required
              hint="10 dígitos, sin espacios."
              error={errors.valor?.message}
              {...register('valor', { setValueAs: (v: string) => digitsOnly(v) })}
            />
          ) : (
            <Input
              label="Referencia"
              autoComplete="off"
              spellCheck={false}
              maxLength={100}
              required
              hint="Tal como aparece en tu recibo."
              error={errors.valor?.message}
              {...register('valor')}
            />
          )}
          <Input
            label="Importe (MXN)"
            type="number"
            inputMode="decimal"
            step="0.01"
            min={product.montoMinimo ?? 0.01}
            max={product.montoMaximo ?? undefined}
            readOnly={product.montoFijo}
            tabIndex={product.montoFijo ? -1 : undefined}
            aria-readonly={product.montoFijo || undefined}
            required
            hint={amountHint(product)}
            error={errors.monto?.message}
            {...register('monto', { valueAsNumber: true })}
          />
          <Button type="submit" variant="secondary" loading={validate.isPending}>
            {validate.isPending ? 'Validando…' : 'Validar'}
          </Button>
        </form>
      </Card>

      <div aria-live="polite" className="flex flex-col gap-4">
        {validate.isError && <Alert tone="danger" title="No pudimos validar">{errorMessage(validate.error)}</Alert>}

        {showInvalid && result && (
          <Alert tone="danger" title={isTopUp ? 'Número con problema' : 'Referencia con problema'}>
            {result.mensaje}
          </Alert>
        )}

        {showValid && validation && (
          <div className="rounded-xl bg-green-50 p-4 ring-1 ring-green-600/30 sm:p-6" role="status">
            <p className="font-semibold text-green-900">✓ {validation.mensaje}</p>
            <div className="mt-3 rounded-lg bg-white px-4">
              <DetailList
                items={[
                  { label: 'Servicio', value: validation.product.nombreProducto },
                  isTopUp
                    ? { label: 'Teléfono', value: validation.telefono }
                    : { label: 'Referencia', value: validation.referencia },
                  { label: 'Importe', value: formatCurrency(validation.monto) },
                ]}
              />
            </div>
            <p className="mt-3 text-xs text-green-900">
              El proveedor no devuelve titular ni adeudo en esta consulta; verifica los datos con tu recibo.
            </p>
          </div>
        )}
      </div>

      <Button fullWidth disabled={!showValid} onClick={() => navigate('/pagar/confirmacion')}>
        Continuar al pago
      </Button>
    </div>
  );
}
