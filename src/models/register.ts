import { z } from 'zod';
import {
  addressText,
  always,
  company,
  CURP_REGEX,
  email,
  income,
  isAdult,
  mobilePhone,
  name,
  optionalAddressText,
  optionalName,
  optionalPhone,
  postalCode,
  RFC_REGEX,
  strongPassword,
  username,
} from './validation';

/**
 * Alta de cliente (POST /api/clientes). Replica las reglas de ClienteRegistrationRequest.
 * El backend rechaza propiedades desconocidas, por eso confirmPassword se elimina antes de enviar.
 * CURP y RFC solo validan su formato oficial (sin comparar contra fecha de nacimiento ni sexo).
 */
export const registerFormSchema = z
  .object({
    nombre: name('Nombre'),
    segundoNombre: optionalName('Segundo nombre'),
    apellidoPaterno: name('Apellido paterno'),
    apellidoMaterno: name('Apellido materno'),
    fechaNacimiento: z
      .string()
      .min(1, 'La fecha de nacimiento es obligatoria')
      .refine(isAdult, 'Debes ser mayor de edad')
      .refine((v) => new Date(`${v}T00:00:00`).getFullYear() >= 1900, 'Revisa el año de nacimiento'),
    curp: z.string().trim().toUpperCase().regex(CURP_REGEX, 'CURP inválida (18 caracteres oficiales)'),
    rfc: z
      .string()
      .trim()
      .toUpperCase()
      .regex(RFC_REGEX, 'RFC inválido')
      .length(13, 'El RFC de persona física tiene 13 caracteres'),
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
    laboral: z.object({
      ocupacion: z.string().min(1, 'Selecciona una ocupación'),
      empresa: company,
      ingresoMensual: income,
    }),
    seguridad: z.object({
      username,
      password: strongPassword,
    }),
    confirmPassword: z.string(),
  })
  .refine((d) => d.seguridad?.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Las contraseñas no coinciden',
    ...always,
  });

export type RegisterForm = z.infer<typeof registerFormSchema>;

/**
 * Cuerpo enviado al backend. ingresoMensual viaja como texto con 2 decimales ("25000.00"): el backend
 * exige escala exacta de 2 (@MontoDecimal) y JSON.stringify convierte 25000.00 en 25000.
 */
export type RegisterRequest = Omit<RegisterForm, 'confirmPassword' | 'laboral'> & {
  laboral: Omit<RegisterForm['laboral'], 'ingresoMensual' | 'empresa'> & { ingresoMensual: string; empresa?: string };
};

/** Catálogos de onboarding (GET /api/catalogos). */
const itemSchema = z.object({ codigo: z.string(), descripcion: z.string() });
export type CatalogItem = z.infer<typeof itemSchema>;

export const onboardingCatalogsSchema = z.object({
  sexos: z.array(itemSchema).default([]),
  estadosCiviles: z.array(itemSchema).default([]),
  nacionalidades: z.array(itemSchema).default([]),
  ocupaciones: z.array(itemSchema).default([]),
  estadosRepublica: z.array(itemSchema).default([]),
  paises: z.array(itemSchema).default([]),
});
export type OnboardingCatalogs = z.infer<typeof onboardingCatalogsSchema>;

/** Datos de domicilio por código postal (GET /api/catalogos/codigo-postal?cp=XXXXX). */
export const postalCodeInfoSchema = z.object({
  codigoPostal: z.string(),
  estado: z.string(),
  municipio: z.string(),
  pais: z.string(),
  colonias: z.array(z.string()).default([]),
});
export type PostalCodeInfo = z.infer<typeof postalCodeInfoSchema>;

/** Lista de municipios o alcaldías por estado (GET /api/catalogos/municipios?estado=...). */
export const municipalitiesSchema = z.array(z.string());

/** Respuesta de disponibilidad (POST /api/clientes/validar). */
export const availabilitySchema = z
  .object({
    disponible: z.boolean(),
    mensaje: z.string().nullish(),
  })
  .loose();
export type AvailabilityResponse = z.infer<typeof availabilitySchema>;

/** Respuesta del alta: solo se usa lo necesario para continuar al login. */
export const registerResponseSchema = z
  .object({
    nombreCompleto: z.string().nullish(),
    username: z.string().nullish(),
    cuenta: z.object({ numeroCuenta: z.string().nullish() }).nullish(),
  })
  .loose();
export type RegisterResponse = z.infer<typeof registerResponseSchema>;
