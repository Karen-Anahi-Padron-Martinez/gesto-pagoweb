import type { ReactNode } from 'react';
import type { Tone } from '../utils/paymentStatus';

type AlertTone = Tone | 'info';

const TONES: Record<AlertTone, string> = {
  success: 'bg-green-50 text-green-900 ring-green-600/30',
  danger: 'bg-red-50 text-red-900 ring-red-600/30',
  warning: 'bg-amber-50 text-amber-900 ring-amber-600/30',
  info: 'bg-sky-50 text-sky-900 ring-sky-600/30',
  neutral: 'bg-slate-50 text-slate-900 ring-slate-400/30',
};

interface AlertProps {
  tone: AlertTone;
  title?: ReactNode;
  children?: ReactNode;
}

export function Alert({ tone, title, children }: AlertProps) {
  const urgent = tone === 'danger' || tone === 'warning';
  return (
    <div role={urgent ? 'alert' : 'status'} className={`rounded-lg p-4 text-sm ring-1 ring-inset ${TONES[tone]}`}>
      {title && <p className="font-semibold">{title}</p>}
      {children && <div className={title ? 'mt-1' : ''}>{children}</div>}
    </div>
  );
}
