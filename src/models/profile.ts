import { z } from 'zod';
import { moneySchema } from './api';
import {
  addressText,
  company,
  email,
  income,
  isAdult,
  mobilePhone,
  name,
  optionalAddressText,
  optionalName,
  optionalPhone,
  postalCode,
} from './validation';

const nullableText = z.string().nullish().transform((v) => v ?? '');

/** datosEditables del perfil: valores actuales con códigos de catálogo (precargan el formulario). */
const editableSchema = z.object({
  nombre: nullableText,
  segundoNombre: nullableText,
  apellidoPaterno: nullableText,
  apellidoMaterno: nullableText,
  fechaNacimiento: nullableText,
  sexo: nullableText,
  nacionalidad: nullableText,
  estadoCivil: nullableText,
  correo: nullableText,
  telefonoMovil: nullableText,
  telefonoAlternativo: nullableText,
  ocupacion: nullableText,
  empresa: nullableText,
  ingresoMensual: moneySchema.nullish(),
  domicilio: z
    .object({
      calle: nullableText,
      numeroExterior: nullableText,
      numeroInterior: nullableText,
      colonia: nullableText,
      municipio: nullableText,
      estado: nullableText,
      codigoPostal: nullableText,
      pais: nullableText,
    })
    .nullish(),
});
export type ProfileEditable = z.infer<typeof editableSchema>;

/** PerfilResponse (POST /api/perfil). */
export const profileSchema = z.object({
  username: z.string(),
  nombreCompleto: z.string().nullish(),
  fechaNacimiento: z.string().nullish(),
  curp: z.string().nullish(),
  rfc: z.string().nullish(),
  correo: z.string().nullish(),
  telefonoMovil: z.string().nullish(),
  telefonoAlternativo: z.string().nullish(),
  ocupacion: z.string().nullish(),
  empresa: z.string().nullish(),
  domicilio: z
    .object({
      calle: z.string().nullish(),
      numeroExterior: z.string().nullish(),
      numeroInterior: z.string().nullish(),
      colonia: z.string().nullish(),
      municipio: z.string().nullish(),
      estado: z.string().nullish(),
      codigoPostal: z.string().nullish(),
      pais: z.string().nullish(),
    })
    .nullish(),
  numeroCuenta: z.string().nullish(),
  estatusCuenta: z.string().nullish(),
  fechaRegistro: z.string().nullish(),
  google2faHabilitado: z.boolean().nullish(),
  datosEditables: editableSchema.nullish(),
});
export type Profile = z.infer<typeof profileSchema>;

export const google2faSetupSchema = z.object({
  habilitado: z.boolean(),
  secreto: z.string(),
  otpauthUri: z.string(),
  qrCodeDataUrl: z.string(),
  emisor: z.string().nullish(),
  cuenta: z.string().nullish(),
});
export type Google2FASetup = z.infer<typeof google2faSetupSchema>;

/** SaldoResponse (POST /api/perfil/saldo); solo los campos que muestra la app. */
export const balanceSchema = z
  .object({
    numeroCuenta: z.string().nullish(),
    saldoDisponible: moneySchema,
    saldoContable: moneySchema.nullish(),
    estatus: z.string().nullish(),
    fechaConsulta: z.string().nullish(),
  })
  .loose();
export type Balance = z.infer<typeof balanceSchema>;

/**
 * Edición del perfil (POST /api/perfil/actualizar). CURP, RFC y correo no se editan.
 * Mismas reglas de formato que el formulario de registro.
 */
export const profileFormSchema = () =>
  z.object({
    nombre: name('Nombre'),
    segundoNombre: optionalName('Segundo nombre'),
    apellidoPaterno: name('Apellido paterno'),
    apellidoMaterno: name('Apellido materno'),
    fechaNacimiento: z
      .string()
      .min(1, 'La fecha de nacimiento es obligatoria')
      .refine(isAdult, 'Debes ser mayor de edad')
      .refine((v) => new Date(`${v}T00:00:00`).getFullYear() >= 1900, 'Revisa el año de nacimiento'),
    sexo: z.string().min(1, 'Selecciona una opción'),
    nacionalidad: z.string().min(1, 'Selecciona una opción'),
    estadoCivil: z.string().min(1, 'Selecciona una opción'),
    correo: email,
    telefonoMovil: mobilePhone,
    telefonoAlternativo: optionalPhone,
    domicilio: z.object({
      calle: addressText('La calle', 100),
      numeroExterior: addressText('El número exterior', 20),
      numeroInterior: optionalAddressText('Número interior', 20),
      colonia: addressText('La colonia', 100),
      municipio: addressText('El municipio', 100),
      estado: z.string().min(1, 'Selecciona un estado'),
      codigoPostal: postalCode,
      pais: z.string().min(1, 'Selecciona un país'),
    }),
    ocupacion: z.string().min(1, 'Selecciona una ocupación'),
    empresa: company,
    ingresoMensual: income,
  });
export type ProfileForm = z.infer<ReturnType<typeof profileFormSchema>>;

/** Cuerpo exacto de ActualizarPerfilRequest: ingreso como texto con 2 decimales, opcionales vacíos omitidos. */
export type ProfileUpdateRequest = Omit<ProfileForm, 'ingresoMensual' | 'empresa'> & {
  ingresoMensual: string;
  empresa?: string;
};
