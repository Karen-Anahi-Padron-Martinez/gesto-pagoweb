import { useState } from 'react';
import { initials } from '../utils/format';
import { safeImageUrl } from '../utils/sanitize';

const SIZES = { sm: 'size-10 text-xs', md: 'size-14 text-sm', lg: 'size-20 text-lg' } as const;

interface ProviderLogoProps {
  name: string;
  logoUrl?: string | null;
  size?: keyof typeof SIZES;
}

/** Logotipo del proveedor; si no hay URL o la imagen falla, muestra las iniciales. */
export function ProviderLogo({ name, logoUrl, size = 'md' }: ProviderLogoProps) {
  const src = safeImageUrl(logoUrl);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = src && failedSrc !== src;

  return (
    <div className={`flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white ring-1 ring-slate-200 ${SIZES[size]}`}>
      {showImage ? (
        <img
          src={src}
          alt={`Logotipo de ${name}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="size-full object-contain p-1"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <span role="img" aria-label={`Logotipo de ${name}`} className="flex size-full items-center justify-center bg-brand-100 font-bold text-brand-800">
          {initials(name)}
        </span>
      )}
    </div>
  );
}
