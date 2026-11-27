import type { Payment } from '../models/payment';
import { DetailList } from './Card';
import { StatusBadge } from './StatusBadge';
import { formatCurrency, formatDateTime, maskTail } from '../utils/format';

/** Datos de una transacción; lo comparten el resultado del pago y el detalle del historial. */
export function TransactionDetails({ payment, serviceName }: { payment: Payment; serviceName?: string | null }) {
  const total = payment.monto != null ? payment.monto + (payment.comision ?? 0) : null;
  return (
    <DetailList
      items={[
        { label: 'Estado', value: <StatusBadge estatus={payment.estatus} /> },
        { label: 'Folio (UPC)', value: payment.upc },
        { label: 'Autorización', value: payment.numAutorizacion },
        { label: 'ID de transacción del proveedor', value: payment.idTxProveedor },
        { label: 'Servicio', value: payment.nombreProducto ?? payment.nombreServicio ?? serviceName ?? null },
        ...(payment.referencia || payment.telefono ? [{ label: 'Referencia', value: payment.referencia ?? payment.telefono }] : []),
        { label: 'Cuenta de cargo', value: maskTail(payment.numeroCuenta) },
        { label: 'Importe', value: formatCurrency(payment.monto) },
        { label: 'Comisión', value: formatCurrency(payment.comision ?? 0) },
        { label: 'Total', value: formatCurrency(total) },
        // Solo el mensaje del proveedor (el backend ya quitó el detalle técnico)
        { label: 'Respuesta del proveedor', value: payment.textoRespuesta },
        { label: 'Fecha', value: formatDateTime(payment.fechaCreacion) },
      ]}
    />
  );
}
