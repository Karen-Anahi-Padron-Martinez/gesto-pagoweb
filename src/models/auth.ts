import { z } from 'zod';
import { always, strongPassword } from './validation';

const passwordRule = z
  .string()
  .min(1, 'La contraseña es obligatoria')
  .min(8, 'La contraseña debe tener al menos 8 caracteres')
  .max(50, 'La contraseña no debe exceder 50 caracteres');

const codeRule = z.string().regex(/^\d{6}$/, 'El código tiene 6 dígitos');

/** Formulario de inicio de sesión. La contraseña solo exige el mínimo: puede ser anterior a las reglas actuales. */
export const loginFormSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, 'El usuario es obligatorio')
    .min(4, 'El usuario debe tener al menos 4 caracteres')
    .max(50, 'El usuario no debe exceder 50 caracteres'),
  password: passwordRule,
});
export type LoginForm = z.infer<typeof loginFormSchema>;

/** Segundo paso del login: código enviado al correo. */
export const loginCodeFormSchema = z.object({ codigo: codeRule });
export type LoginCodeForm = z.infer<typeof loginCodeFormSchema>;

/** LoginDesafioResponse (POST /api/auth/login): la contraseña fue correcta y se envió el código. */
export const loginChallengeSchema = z.object({
  requiereCodigo: z.boolean(),
  username: z.string(),
  metodo2fa: z.string().nullish(),
  requiereConfiguracion2fa: z.boolean().nullish(),
  secreto2fa: z.string().nullish(),
  otpauthUri2fa: z.string().nullish(),
  qrCodeDataUrl: z.string().nullish(),
  correoEnmascarado: z.string().nullish(),
  codigoExpiraEn: z.string().nullish(),
  mensaje: z.string().nullish(),
});
export type LoginChallenge = z.infer<typeof loginChallengeSchema>;

/** LoginResponse del backend (POST /api/auth/login/verificar). */
export const loginResponseSchema = z.object({
  autenticado: z.boolean(),
  loggeado: z.boolean().nullish(),
  mensaje: z.string().nullish(),
  username: z.string(),
  clienteNombreCompleto: z.string().nullish(),
  numeroCuenta: z.string().nullish(),
  curp: z.string().nullish(),
  rfc: z.string().nullish(),
  accessToken: z.string().min(1),
  tokenType: z.string().nullish(),
  expiraEn: z.string(),
});
export type LoginResponse = z.infer<typeof loginResponseSchema>;

/** Recuperación de contraseña, paso 1. */
export const recoveryRequestFormSchema = z.object({
  identificador: z.string().trim().min(1, 'Ingresa tu usuario o correo').max(100, 'Máximo 100 caracteres'),
});
export type RecoveryRequestForm = z.infer<typeof recoveryRequestFormSchema>;

/** Nueva contraseña con confirmación (recuperación y cambio desde el perfil). */
const newPasswordFields = {
  nuevaPassword: strongPassword,
  confirmPassword: z.string(),
};
const passwordsMatch = {
  path: ['confirmPassword'],
  message: 'Las contraseñas no coinciden',
  ...always,
};

/** Recuperación de contraseña, paso 2. */
export const recoveryResetFormSchema = z
  .object({ codigo: codeRule, ...newPasswordFields })
  .refine((d) => d.nuevaPassword === d.confirmPassword, passwordsMatch);
export type RecoveryResetForm = z.infer<typeof recoveryResetFormSchema>;

/** Cambio de contraseña desde el perfil. */
export const changePasswordFormSchema = z
  .object({ passwordActual: z.string().min(1, 'Ingresa tu contraseña actual'), ...newPasswordFields })
  .refine((d) => d.nuevaPassword === d.confirmPassword, passwordsMatch);
export type ChangePasswordForm = z.infer<typeof changePasswordFormSchema>;

export interface SessionUser {
  username: string;
  nombre: string;
  numeroCuenta: string | null;
  curp: string | null;
  rfc: string | null;
}

export interface Session {
  token: string;
  /** Epoch en ms en que vence el JWT. */
  expiresAt: number;
  user: SessionUser;
}
