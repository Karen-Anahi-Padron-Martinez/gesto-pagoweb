/** Quita caracteres de control y espacios sobrantes de una entrada de texto libre. */
export function cleanText(value: string): string {
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim();
}

/** Deja solo dígitos (teléfonos, códigos, CP). */
export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

/** Deja solo letras (con acentos y ñ) y espacios (nombres y apellidos). */
export function lettersOnly(value: string): string {
  return value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s]/g, '');
}

/** Mayúsculas sin espacios (CURP, RFC). */
export function upperId(value: string): string {
  return value.replace(/\s/g, '').toUpperCase();
}

/** Solo URLs http(s) absolutas para imágenes externas; cualquier otro esquema se descarta. */
export function safeImageUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

/**
 * Ruta interna segura para redirigir tras el login. Rechaza URLs absolutas, "//host" y "\\host"
 * para evitar redirecciones abiertas.
 */
export function safeInternalPath(value: unknown, fallback = '/catalogo'): string {
  if (typeof value !== 'string') return fallback;
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return fallback;
  return value;
}

/** Compila una expresión regular del catálogo; si es inválida se ignora (igual que el backend). */
export function compileRegex(pattern: string | null | undefined): RegExp | null {
  if (!pattern) return null;
  try {
    return new RegExp(pattern);
  } catch {
    return null;
  }
}
