import type { Payment } from '../models/payment';
import { DetailList } from './Card';
import { StatusBadge } from './StatusBadge';
import { formatCurrency, formatDateTime, maskTail } from '../utils/format';

/** Datos de una transacción; lo comparten el resultado del pago y el detalle del historial. */
export function TransactionDetails({
  payment,
  serviceName,
  legend,
}: {
  payment: Payment;
  serviceName?: string | null;
  legend?: string | null;
}) {
  const productLegend = payment.leyenda?.trim() || legend?.trim() || null;
  return (
    <div className="flex flex-col gap-4">
      <DetailList
        items={[
          { label: 'Estado', value: <StatusBadge estatus={payment.estatus} /> },
          { label: 'Folio (UPC)', value: payment.upc },
          { label: 'Autorización', value: payment.numAutorizacion },
          { label: 'ID de transacción del proveedor', value: payment.idTxProveedor },
          { label: 'Servicio', value: payment.nombreProducto ?? payment.nombreServicio ?? serviceName ?? null },
          ...(payment.referencia || payment.telefono ? [{ label: 'Referencia', value: payment.referencia ?? payment.telefono }] : []),
          { label: 'Cuenta de cargo', value: maskTail(payment.numeroCuenta) },
          { label: 'Total', value: formatCurrency(payment.monto) },
          // Solo el mensaje del proveedor (el backend ya quitó el detalle técnico)
          { label: 'Respuesta del proveedor', value: payment.textoRespuesta },
          { label: 'Fecha', value: formatDateTime(payment.fechaCreacion) },
        ]}
      />
      {productLegend && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600">
          <p className="mb-1 font-semibold text-slate-800">Información del servicio</p>
          <p>{productLegend}</p>
        </div>
      )}
    </div>
  );
}
