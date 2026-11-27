const currency = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

const dateTime = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' });

const dateOnly = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium' });

export function formatCurrency(value: number | null | undefined): string {
  return value == null || Number.isNaN(value) ? '—' : currency.format(value);
}

/** El backend envía LocalDateTime sin zona (hora del servidor) e Instant con "Z". */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : dateTime.format(date);
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime()) ? '—' : dateOnly.format(date);
}

/** Muestra solo los últimos 4 caracteres de un identificador financiero. */
export function maskTail(value: string | null | undefined, visible = 4): string {
  if (!value) return '—';
  return value.length <= visible ? value : `${'•'.repeat(Math.min(value.length - visible, 6))}${value.slice(-visible)}`;
}

export function initials(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? '?').slice(0, 2)).toUpperCase();
}
