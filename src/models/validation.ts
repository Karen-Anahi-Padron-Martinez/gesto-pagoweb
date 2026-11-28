import { z } from 'zod';

/**
 * Reglas de los campos de texto, iguales a las del backend (PatronesTexto.java). Se comparten entre el
 * registro, el perfil y los formularios de contraseña.
 */
export const NAME_REGEX = /^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s]+$/;
export const ADDRESS_REGEX = /^[\p{L}\p{N}\s.,#'/°-]+$/u;
export const COMPANY_REGEX = /^[\p{L}\p{N}\s.,&'()-]*$/u;
export const USERNAME_REGEX = /^[a-zA-Z0-9._-]{4,50}$/;
export const CURP_REGEX = /^[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z0-9]{2}$/;
export const RFC_REGEX = /^[A-Z&Ñ]{3,4}\d{6}[A-Z0-9]{3}$/;
export const MAX_INCOME = 9_999_999.99;

export const ADDRESS_MESSAGE = "Solo letras, números, espacios y . , # ' / ° -";

export const name = (label: string) =>
  z
    .string()
    .trim()
    .min(3, `${label}: mínimo 3 caracteres`)
    .max(50, `${label}: máximo 50 caracteres`)
    .regex(NAME_REGEX, `${label}: solo letras y espacios`);

export const optionalName = (label: string) =>
  z
    .string()
    .trim()
    .refine((v) => v.length === 0 || v.length >= 3, `${label}: mínimo 3 caracteres`)
    .max(50, `${label}: máximo 50 caracteres`)
    .regex(/^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s]*$/, `${label}: solo letras y espacios`);

export const addressText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} es obligatorio`)
    .max(max, `${label}: máximo ${max} caracteres`)
    .regex(ADDRESS_REGEX, ADDRESS_MESSAGE);

export const optionalAddressText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, `${label}: máximo ${max} caracteres`)
    .refine((v) => v === '' || ADDRESS_REGEX.test(v), ADDRESS_MESSAGE);

export const company = z
  .string()
  .trim()
  .refine((v) => v.length === 0 || v.length >= 2, 'Empresa: mínimo 2 caracteres')
  .max(100, 'Empresa: máximo 100 caracteres')
  .regex(COMPANY_REGEX, "La empresa solo admite letras, números, espacios y . , & ' ( ) -");

export const income = z
  .number({ error: 'Selecciona un rango de ingreso' })
  .min(0.01, 'Selecciona un rango de ingreso')
  .max(MAX_INCOME, 'El ingreso no puede exceder $9,999,999.99')
  .refine((v) => Math.abs(Math.round(v * 100) - v * 100) < 1e-6, 'Máximo 2 decimales');

export const INCOME_RANGES = [
  { value: '5000', label: 'Menos de $5,000', max: 5000 },
  { value: '10000', label: '$5,001 a $10,000', max: 10000 },
  { value: '20000', label: '$10,001 a $20,000', max: 20000 },
  { value: '35000', label: '$20,001 a $35,000', max: 35000 },
  { value: '50000', label: '$35,001 a $50,000', max: 50000 },
  { value: '100000', label: '$50,001 a $100,000', max: 100000 },
  { value: '150000', label: 'Más de $100,000', max: Number.POSITIVE_INFINITY },
] as const;

export const INCOME_RANGE_OPTIONS = INCOME_RANGES.map(({ value, label }) => ({ value, label }));

/** Mapea un ingreso numérico guardado al rango correspondiente del selector. */
export function incomeToRangeValue(amount: number | null | undefined): string {
  if (amount == null || !Number.isFinite(amount) || amount <= 0) return '';
  const match = INCOME_RANGES.find((r) => amount <= r.max);
  return match ? match.value : INCOME_RANGES[INCOME_RANGES.length - 1].value;
}

export const email = z.string().trim().min(1, 'El correo es obligatorio').max(100, 'Correo: máximo 100 caracteres').pipe(z.email('Correo inválido'));

export const mobilePhone = z.string().regex(/^\d{10}$/, 'El teléfono móvil debe tener 10 dígitos');
export const optionalPhone = z.string().regex(/^(\d{10})?$/, 'El teléfono alternativo debe tener 10 dígitos');
export const postalCode = z.string().regex(/^\d{5}$/, 'El código postal debe tener 5 dígitos');

export const username = z
  .string()
  .trim()
  .min(4, 'Usuario: mínimo 4 caracteres')
  .max(50, 'Usuario: máximo 50 caracteres')
  .regex(USERNAME_REGEX, 'Usuario: solo letras sin acentos, números, punto, guion y guion bajo');

/** Contraseña nueva: igual que PatronesTexto.PASSWORD del backend. */
export const strongPassword = z
  .string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres')
  .max(72, 'La contraseña no debe exceder 72 caracteres')
  .regex(/^\S+$/, 'La contraseña no debe tener espacios')
  .regex(/[a-z]/, 'Incluye al menos una minúscula')
  .regex(/[A-Z]/, 'Incluye al menos una mayúscula')
  .regex(/\d/, 'Incluye al menos un número')
  .regex(/[^A-Za-z0-9\s]/, 'Incluye al menos un carácter especial');

export const PASSWORD_HINT = 'Mínimo 8 caracteres, con mayúscula, minúscula, número y carácter especial.';

export function isAdult(value: string): boolean {
  const birth = new Date(`${value}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return false;
  const limit = new Date();
  limit.setFullYear(limit.getFullYear() - 18);
  return birth <= limit;
}

/** Siempre evalúa la regla, aunque otros campos del formulario sigan vacíos (registro por pasos). */
export const always = { when: () => true } as const;
