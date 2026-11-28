import { describe, expect, it } from 'vitest';
import { CURP_REGEX, RFC_REGEX, incomeToRangeValue, name, optionalName, strongPassword, username, addressText, company } from './validation';
import { postalCodeInfoSchema, registerFormSchema } from './register';
import { profileFormSchema } from './profile';

const CURP = 'LOAK950310MDFRPR07';

describe('formato de CURP y RFC', () => {
  it('valida únicamente el formato oficial sin exigir coincidencia con fecha de nacimiento', () => {
    expect(CURP_REGEX.test(CURP)).toBe(true);
    expect(CURP_REGEX.test('CURP_INVALIDA')).toBe(false);
    expect(RFC_REGEX.test('LOAK950310AB1')).toBe(true);
    expect(RFC_REGEX.test('LOAK950310')).toBe(false);
  });

  it('parsea la respuesta de código postal del catálogo', () => {
    const parsed = postalCodeInfoSchema.parse({
      codigoPostal: '06600',
      estado: 'CIUDAD_DE_MEXICO',
      municipio: 'Cuauhtémoc',
      pais: 'MEXICO',
      colonias: ['Juárez'],
    });
    expect(parsed.estado).toBe('CIUDAD_DE_MEXICO');
    expect(parsed.municipio).toBe('Cuauhtémoc');
    expect(parsed.pais).toBe('MEXICO');
    expect(parsed.colonias).toEqual(['Juárez']);
  });
});

describe('campos de texto', () => {
  it('contraseña nueva: mayúscula, minúscula, número, carácter especial y sin espacios', () => {
    expect(strongPassword.safeParse('Segura#2026').success).toBe(true);
    expect(strongPassword.safeParse('Segura2026').success).toBe(false);
    expect(strongPassword.safeParse('segura#2026').success).toBe(false);
    expect(strongPassword.safeParse('SEGURA#2026').success).toBe(false);
    expect(strongPassword.safeParse('Segura#SinNum').success).toBe(false);
    expect(strongPassword.safeParse('Segura #2026').success).toBe(false);
  });

  it('mapea ingresos numéricos al rango correspondiente', () => {
    expect(incomeToRangeValue(4500)).toBe('5000');
    expect(incomeToRangeValue(15000)).toBe('20000');
    expect(incomeToRangeValue(120000)).toBe('150000');
    expect(incomeToRangeValue(null)).toBe('');
  });

  it('usuario y domicilio solo con caracteres permitidos', () => {
    expect(username.safeParse('karla.lopez_95').success).toBe(true);
    expect(username.safeParse('karla lópez').success).toBe(false);
    expect(addressText('La calle', 100).safeParse('Av. Insurgentes Sur #456-B').success).toBe(true);
    expect(addressText('La calle', 100).safeParse('<script>').success).toBe(false);
    expect(company.safeParse('Sistemas & Datos S.A. (MX)').success).toBe(true);
    expect(company.safeParse('').success).toBe(true);
    expect(company.safeParse('A').success).toBe(false);
    expect(company.safeParse('AB').success).toBe(true);
    expect(name('Nombre').safeParse('An').success).toBe(false);
    expect(name('Nombre').safeParse('Ana').success).toBe(true);
    expect(optionalName('Segundo nombre').safeParse('').success).toBe(true);
    expect(optionalName('Segundo nombre').safeParse('Lu').success).toBe(false);
    expect(optionalName('Segundo nombre').safeParse('Luz').success).toBe(true);
  });
});

describe('registro por pasos', () => {
  it('acepta CURP y RFC con formato válido aunque no coincidan con fecha de nacimiento ni sexo', () => {
    const result = registerFormSchema.safeParse({
      nombre: 'Karla',
      segundoNombre: '',
      apellidoPaterno: 'Lopez',
      apellidoMaterno: 'Arias',
      fechaNacimiento: '1990-01-01',
      curp: CURP,
      rfc: 'LOAK950310AB1',
      sexo: 'MASCULINO',
      laboral: { ingresoMensual: Number.NaN },
    });
    expect(result.success).toBe(false);
    const curpIssues = result.error?.issues.filter((i) => i.path.join('.') === 'curp') ?? [];
    const rfcIssues = result.error?.issues.filter((i) => i.path.join('.') === 'rfc') ?? [];
    expect(curpIssues).toEqual([]);
    expect(rfcIssues).toEqual([]);
  });

  it('rechaza CURP y RFC con formato inválido', () => {
    const result = registerFormSchema.safeParse({
      curp: 'INVALIDA',
      rfc: '123',
      laboral: { ingresoMensual: Number.NaN },
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues.some((i) => i.path.join('.') === 'curp')).toBe(true);
    expect(result.error?.issues.some((i) => i.path.join('.') === 'rfc')).toBe(true);
  });
});

describe('edición de perfil', () => {
  const base = {
    nombre: 'Karla',
    segundoNombre: '',
    apellidoPaterno: 'Lopez',
    apellidoMaterno: 'Arias',
    fechaNacimiento: '1995-03-10',
    sexo: 'FEMENINO',
    nacionalidad: 'MEXICANA',
    estadoCivil: 'SOLTERO',
    correo: 'karla@correo.com',
    telefonoMovil: '5512345678',
    telefonoAlternativo: '',
    domicilio: {
      calle: 'Reforma',
      numeroExterior: '10',
      numeroInterior: '',
      colonia: 'Juarez',
      municipio: 'Cuauhtemoc',
      estado: 'CIUDAD_DE_MEXICO',
      codigoPostal: '06600',
      pais: 'MEXICO',
    },
    ocupacion: 'EMPLEADO',
    empresa: '',
    ingresoMensual: 20000,
  };
  const schema = profileFormSchema();

  it('acepta los datos actuales y rechaza números en nombres', () => {
    expect(schema.safeParse(base).success).toBe(true);
    expect(schema.safeParse({ ...base, nombre: 'Karla123' }).success).toBe(false);
    expect(schema.safeParse({ ...base, apellidoPaterno: 'Lopez9' }).success).toBe(false);
  });

  it('permite fecha de nacimiento y sexo independientes de la CURP mientras sea mayor de edad', () => {
    expect(schema.safeParse({ ...base, fechaNacimiento: '1990-01-01', sexo: 'MASCULINO' }).success).toBe(true);
  });
});
