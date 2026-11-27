import { statusMeta, type Tone } from '../utils/paymentStatus';

const TONES: Record<Tone, string> = {
  success: 'bg-green-100 text-green-800 ring-green-600/20',
  danger: 'bg-red-100 text-red-800 ring-red-600/20',
  warning: 'bg-amber-100 text-amber-900 ring-amber-600/30',
  neutral: 'bg-slate-100 text-slate-700 ring-slate-500/20',
};

export function StatusBadge({ estatus }: { estatus: string }) {
  const { label, tone } = statusMeta(estatus);
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${TONES[tone]}`}>
      {label}
    </span>
  );
}
