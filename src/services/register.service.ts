import { clientsApi } from '../api/clients.api';
import type { RegisterForm, RegisterRequest } from '../models/register';
import { cleanText } from '../utils/sanitize';

/** Convierte el formulario al contrato exacto de ClienteRegistrationRequest (sin campos extra). */
function toRequest(form: RegisterForm): RegisterRequest {
  const { confirmPassword: _omit, ...rest } = form;
  return {
    ...rest,
    nombre: cleanText(rest.nombre),
    segundoNombre: cleanText(rest.segundoNombre),
    apellidoPaterno: cleanText(rest.apellidoPaterno),
    apellidoMaterno: cleanText(rest.apellidoMaterno),
    domicilio: {
      ...rest.domicilio,
      calle: cleanText(rest.domicilio.calle),
      colonia: cleanText(rest.domicilio.colonia),
      municipio: cleanText(rest.domicilio.municipio),
    },
    laboral: {
      ocupacion: rest.laboral.ocupacion,
      // Empresa es opcional: vacía no se envía
      empresa: cleanText(rest.laboral.empresa) || undefined,
      ingresoMensual: rest.laboral.ingresoMensual.toFixed(2),
    },
  };
}

export async function registerClient(form: RegisterForm) {
  const { data, message } = await clientsApi.register(toRequest(form));
  return { data, message };
}

export async function fetchOnboardingCatalogs() {
  return (await clientsApi.onboardingCatalogs()).data;
}

export async function fetchPostalCode(cp: string) {
  return (await clientsApi.postalCode(cp)).data;
}

export async function fetchMunicipalities(estado: string) {
  return (await clientsApi.municipalities(estado)).data;
}

export async function fetchColonias(estado: string, municipio: string) {
  return (await clientsApi.colonias(estado, municipio)).data;
}

export async function checkEmailAvailable(correo: string) {
  return (await clientsApi.checkAvailability({ correo: correo.trim().toLowerCase() })).data;
}

export async function checkUsernameAvailable(username: string) {
  return (await clientsApi.checkAvailability({ username: username.trim() })).data;
}
