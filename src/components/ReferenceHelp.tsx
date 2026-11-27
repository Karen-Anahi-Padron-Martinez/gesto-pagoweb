import { useState } from 'react';
import { safeImageUrl } from '../utils/sanitize';

/**
 * Imagen del recibo que señala dónde está la referencia (servidor público de Gestopago).
 * No todos los servicios la tienen: si la imagen no existe, el bloque no se muestra.
 */
export function ReferenceHelp({ imageUrl, serviceName }: { imageUrl?: string | null; serviceName: string }) {
  const src = safeImageUrl(imageUrl);
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;

  return (
    <details className="group rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
      <summary className="cursor-pointer text-sm font-medium text-brand-700 select-none">¿Dónde encuentro mi referencia?</summary>
      <img
        src={src}
        alt={`Recibo de ${serviceName} con la ubicación de la referencia`}
        loading="lazy"
        referrerPolicy="no-referrer"
        className="mt-3 max-h-96 w-full rounded-md bg-white object-contain"
        onError={() => setFailed(true)}
      />
    </details>
  );
}
