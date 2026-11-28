import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Controller, useForm, type FieldErrors, type FieldPath } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { mergeUniqueOptions, useColonias, useMunicipalities, useOnboardingCatalogs, usePostalCodeAutofill, useRegister } from '../hooks/useRegister';
import { checkEmailAvailable, checkUsernameAvailable } from '../services/register.service';
import { registerFormSchema, type CatalogItem, type RegisterForm } from '../models/register';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Combobox, Input, Select } from '../components/Input';
import { Loader } from '../components/Loader';
import { ErrorState } from '../components/States';
import { INCOME_RANGE_OPTIONS, PASSWORD_HINT } from '../models/validation';
import { errorMessage } from '../utils/errors';
import { digitsOnly, lettersOnly, upperId } from '../utils/sanitize';
import { AuthShell } from './AuthShell';

const onLettersInput = (e: FormEvent<HTMLInputElement>) => {
  e.currentTarget.value = lettersOnly(e.currentTarget.value);
};
const onDigitsInput = (e: FormEvent<HTMLInputElement>) => {
  e.currentTarget.value = digitsOnly(e.currentTarget.value);
};
const onUpperInput = (e: FormEvent<HTMLInputElement>) => {
  e.currentTarget.value = upperId(e.currentTarget.value);
};

const toOptions = (items: CatalogItem[]) => items.map((i) => ({ value: i.codigo, label: i.descripcion }));

const DEFAULTS: RegisterForm = {
  nombre: '',
  segundoNombre: '',
  apellidoPaterno: '',
  apellidoMaterno: '',
  fechaNacimiento: '',
  curp: '',
  rfc: '',
  sexo: '',
  nacionalidad: '',
  estadoCivil: '',
  correo: '',
  telefonoMovil: '',
  telefonoAlternativo: '',
  domicilio: { calle: '', numeroExterior: '', numeroInterior: '', colonia: '', municipio: '', estado: '', codigoPostal: '', pais: '' },
  laboral: { ocupacion: '', empresa: '', ingresoMensual: Number.NaN },
  seguridad: { username: '', password: '' },
  confirmPassword: '',
};

/** Pasos del alta: cada uno valida solo sus campos antes de avanzar. */
const STEPS: { title: string; subtitle: string; fields: FieldPath<RegisterForm>[] }[] = [
  {
    title: 'Tus datos',
    subtitle: 'Como aparecen en tu identificación oficial.',
    fields: ['nombre', 'segundoNombre', 'apellidoPaterno', 'apellidoMaterno', 'fechaNacimiento', 'sexo'],
  },
  {
    title: 'Identificación',
    subtitle: 'Necesitamos tu CURP y RFC para abrir la cuenta.',
    fields: ['curp', 'rfc', 'nacionalidad', 'estadoCivil'],
  },
  {
    title: 'Contacto',
    subtitle: 'A este correo enviaremos tus códigos de seguridad.',
    fields: ['correo', 'telefonoMovil', 'telefonoAlternativo'],
  },
  {
    title: 'Domicilio',
    subtitle: 'Tu domicilio actual.',
    fields: [
      'domicilio.codigoPostal',
      'domicilio.pais',
      'domicilio.estado',
      'domicilio.municipio',
      'domicilio.colonia',
      'domicilio.calle',
      'domicilio.numeroExterior',
      'domicilio.numeroInterior',
    ],
  },
  {
    title: 'Trabajo',
    subtitle: 'Tu ocupación e ingreso mensual.',
    fields: ['laboral.ocupacion', 'laboral.empresa', 'laboral.ingresoMensual'],
  },
  {
    title: 'Acceso',
    subtitle: 'Con estos datos entrarás a la web y a la app móvil.',
    fields: ['seguridad.username', 'seguridad.password', 'confirmPassword'],
  },
];

function hasError(errors: FieldErrors<RegisterForm>, path: string): boolean {
  return Boolean(path.split('.').reduce<unknown>((node, key) => (node as Record<string, unknown> | undefined)?.[key], errors));
}

function Grid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>;
}

function Progress({ step }: { step: number }) {
  return (
    <div className="mb-6">
      <p className="mb-2 text-xs font-medium text-slate-500">
        Paso {step + 1} de {STEPS.length}
      </p>
      <ol className="flex gap-1.5" aria-label="Progreso del registro">
        {STEPS.map((s, i) => (
          <li
            key={s.title}
            aria-current={i === step ? 'step' : undefined}
            className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-brand-600' : 'bg-slate-200'}`}
          >
            <span className="sr-only">
              {s.title}
              {i < step ? ' (completado)' : ''}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const catalogs = useOnboardingCatalogs();
  const registration = useRegister();
  const [step, setStep] = useState(0);
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  const {
    register,
    control,
    handleSubmit,
    trigger,
    watch,
    getValues,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<RegisterForm>({ resolver: zodResolver(registerFormSchema), defaultValues: DEFAULTS, mode: 'onChange' });

  const postalCodeValue = watch('domicilio.codigoPostal');
  const estadoValue = watch('domicilio.estado');
  const municipioValue = watch('domicilio.municipio');
  const municipalities = useMunicipalities(estadoValue);
  const coloniasQuery = useColonias(estadoValue, municipioValue);
  const postalLookup = usePostalCodeAutofill({
    postalCode: postalCodeValue,
    catalogs: catalogs.data,
    onApply: (info) => {
      const cat = catalogs.data;
      setValue('domicilio.municipio', info.municipio, { shouldValidate: true, shouldDirty: true });
      if (cat?.estadosRepublica.some((e) => e.codigo === info.estado)) {
        setValue('domicilio.estado', info.estado, { shouldValidate: true, shouldDirty: true });
      }
      if (cat?.paises.some((p) => p.codigo === info.pais)) {
        setValue('domicilio.pais', info.pais, { shouldValidate: true, shouldDirty: true });
      }
    },
  });
  const coloniaOptions = mergeUniqueOptions(postalLookup.colonias, coloniasQuery.data);

  // Al cambiar de paso, el foco va al título para que los lectores de pantalla anuncien el nuevo paso
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  const isLast = step === STEPS.length - 1;

  const verifyEmailAvailability = async (): Promise<boolean> => {
    const correo = getValues('correo').trim();
    if (!correo || !(await trigger('correo'))) return false;
    try {
      const res = await checkEmailAvailable(correo);
      if (!res.disponible) {
        setError('correo', { type: 'manual', message: 'Este correo electrónico ya está en uso' });
        return false;
      }
      clearErrors('correo');
    } catch {
      // Si el servicio de prevalidación no responde, se valida al registrar
    }
    return true;
  };

  const verifyUsernameAvailability = async (): Promise<boolean> => {
    const username = getValues('seguridad.username').trim();
    if (!username || !(await trigger('seguridad.username'))) return false;
    try {
      const res = await checkUsernameAvailable(username);
      if (!res.disponible) {
        setError('seguridad.username', { type: 'manual', message: 'Este usuario ya está en uso' });
        return false;
      }
      clearErrors('seguridad.username');
    } catch {
      // Si el servicio de prevalidación no responde, se valida al registrar
    }
    return true;
  };

  const next = async () => {
    if (!(await trigger(STEPS[step].fields, { shouldFocus: true }))) return;
    if (step === 2) {
      setCheckingAvailability(true);
      const available = await verifyEmailAvailability();
      setCheckingAvailability(false);
      if (!available) return;
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const onValid = async (form: RegisterForm) => {
    setCheckingAvailability(true);
    const available = await verifyUsernameAvailability();
    setCheckingAvailability(false);
    if (!available) return;

    registration.mutate(form, {
      onSuccess: () => navigate('/login', { replace: true, state: { registeredUsername: form.seguridad.username } }),
      onError: (err) => {
        const msg = errorMessage(err).toLowerCase();
        if (msg.includes('correo')) {
          setError('correo', { type: 'manual', message: 'Este correo electrónico ya está en uso' });
          setStep(2);
        } else if (msg.includes('usuario')) {
          setError('seguridad.username', { type: 'manual', message: 'Este usuario ya está en uso' });
        } else if (msg.includes('curp')) {
          setError('curp', { type: 'manual', message: 'Esta CURP ya está registrada' });
          setStep(1);
        } else if (msg.includes('rfc')) {
          setError('rfc', { type: 'manual', message: 'Este RFC ya está registrado' });
          setStep(1);
        }
      },
    });
  };

  // Si algo de un paso anterior quedó inválido, se regresa a ese paso
  const onInvalid = (formErrors: FieldErrors<RegisterForm>) => {
    const target = STEPS.findIndex((s) => s.fields.some((f) => hasError(formErrors, f)));
    if (target >= 0 && target !== step) setStep(target);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isLast) {
      void handleSubmit(onValid, onInvalid)();
    } else {
      void next();
    }
  };

  if (catalogs.isPending) {
    return (
      <AuthShell title="Crear cuenta">
        <Loader label="Cargando formulario…" />
      </AuthShell>
    );
  }

  if (catalogs.isError) {
    return (
      <AuthShell title="Crear cuenta">
        <ErrorState message={errorMessage(catalogs.error)} onRetry={() => catalogs.refetch()} retrying={catalogs.isFetching} />
      </AuthShell>
    );
  }

  const c = catalogs.data;
  const digits = { setValueAs: (v: string) => digitsOnly(v) };
  const upper = { setValueAs: (v: string) => upperId(v) };
  const current = STEPS[step];

  return (
    <AuthShell title="Crear cuenta" subtitle="Solo te tomará unos minutos." wide>
      <Progress step={step} />

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
        <div>
          <h2 ref={headingRef} tabIndex={-1} className="text-lg font-semibold text-slate-900 focus:outline-none">
            {current.title}
          </h2>
          <p className="text-sm text-slate-600">{current.subtitle}</p>
        </div>

        {step === 0 && (
          <Grid>
            <Input label="Nombre" autoComplete="given-name" required hint="Solo letras, mínimo 3 y máximo 50 caracteres." onInput={onLettersInput} error={errors.nombre?.message} maxLength={50} {...register('nombre')} />
            <Input label="Segundo nombre (opcional)" autoComplete="additional-name" hint="Opcional. Solo letras, mínimo 3 y máximo 50 caracteres." onInput={onLettersInput} error={errors.segundoNombre?.message} maxLength={50} {...register('segundoNombre')} />
            <Input label="Apellido paterno" autoComplete="family-name" required hint="Solo letras, mínimo 3 y máximo 50 caracteres." onInput={onLettersInput} error={errors.apellidoPaterno?.message} maxLength={50} {...register('apellidoPaterno')} />
            <Input label="Apellido materno" required hint="Solo letras, mínimo 3 y máximo 50 caracteres." onInput={onLettersInput} error={errors.apellidoMaterno?.message} maxLength={50} {...register('apellidoMaterno')} />
            <Input label="Fecha de nacimiento" type="date" autoComplete="bday" required error={errors.fechaNacimiento?.message} {...register('fechaNacimiento')} />
            <Select label="Sexo" required options={toOptions(c.sexos)} error={errors.sexo?.message} {...register('sexo')} />
          </Grid>
        )}

        {step === 1 && (
          <Grid>
            <Input label="CURP" maxLength={18} autoCapitalize="characters" spellCheck={false} required className="uppercase" onInput={onUpperInput} error={errors.curp?.message} {...register('curp', upper)} />
            <Input label="RFC" maxLength={13} autoCapitalize="characters" spellCheck={false} required className="uppercase" onInput={onUpperInput} error={errors.rfc?.message} {...register('rfc', upper)} />
            <Select label="Nacionalidad" required options={toOptions(c.nacionalidades)} error={errors.nacionalidad?.message} {...register('nacionalidad')} />
            <Select label="Estado civil" required options={toOptions(c.estadosCiviles)} error={errors.estadoCivil?.message} {...register('estadoCivil')} />
          </Grid>
        )}

        {step === 2 && (
          <Grid>
            <div className="sm:col-span-2">
              <Input
                label="Correo electrónico"
                type="email"
                autoComplete="email"
                required
                hint="Aquí recibirás los códigos para entrar y autorizar pagos."
                error={errors.correo?.message}
                maxLength={100}
                {...register('correo', { onBlur: () => { void verifyEmailAvailability(); } })}
              />
            </div>
            <Input label="Teléfono móvil" type="tel" inputMode="numeric" maxLength={10} autoComplete="tel-national" required onInput={onDigitsInput} error={errors.telefonoMovil?.message} {...register('telefonoMovil', digits)} />
            <Input label="Teléfono alternativo (opcional)" type="tel" inputMode="numeric" maxLength={10} onInput={onDigitsInput} error={errors.telefonoAlternativo?.message} {...register('telefonoAlternativo', digits)} />
          </Grid>
        )}

        {step === 3 && (
          <Grid>
            <Input
              label="Código postal"
              inputMode="numeric"
              maxLength={5}
              autoComplete="postal-code"
              required
              onInput={onDigitsInput}
              hint={postalLookup.hint ?? 'Al capturar los 5 dígitos se completan estado, municipio y país.'}
              error={errors.domicilio?.codigoPostal?.message}
              {...register('domicilio.codigoPostal', digits)}
            />
            <Select label="País" required options={toOptions(c.paises)} error={errors.domicilio?.pais?.message} {...register('domicilio.pais')} />
            <Select label="Estado" required options={toOptions(c.estadosRepublica)} error={errors.domicilio?.estado?.message} {...register('domicilio.estado')} />
            <Controller
              name="domicilio.municipio"
              control={control}
              render={({ field }) => (
                <Combobox
                  label="Municipio o alcaldía"
                  required
                  maxLength={100}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  name={field.name}
                  ref={field.ref}
                  options={municipalities.data ?? []}
                  loading={municipalities.isFetching}
                  placeholder={estadoValue ? 'Selecciona o escribe tu municipio' : 'Selecciona un estado o CP'}
                  error={errors.domicilio?.municipio?.message}
                />
              )}
            />
            <Controller
              name="domicilio.colonia"
              control={control}
              render={({ field }) => (
                <Combobox
                  label="Colonia"
                  required
                  maxLength={100}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  name={field.name}
                  ref={field.ref}
                  options={coloniaOptions}
                  loading={postalLookup.isLoading || coloniasQuery.isFetching}
                  placeholder={coloniaOptions.length > 0 ? 'Selecciona o escribe tu colonia' : 'Nombre de tu colonia'}
                  error={errors.domicilio?.colonia?.message}
                />
              )}
            />
            <Input label="Calle" autoComplete="address-line1" required hint="Máximo 100 caracteres." error={errors.domicilio?.calle?.message} maxLength={100} {...register('domicilio.calle')} />
            <Input label="Núm. exterior" required error={errors.domicilio?.numeroExterior?.message} maxLength={20} {...register('domicilio.numeroExterior')} />
            <Input label="Núm. interior (opcional)" error={errors.domicilio?.numeroInterior?.message} maxLength={20} {...register('domicilio.numeroInterior')} />
          </Grid>
        )}

        {step === 4 && (
          <Grid>
            <Select label="Ocupación" required options={toOptions(c.ocupaciones)} error={errors.laboral?.ocupacion?.message} {...register('laboral.ocupacion')} />
            <Input label="Empresa (opcional)" autoComplete="organization" hint="Opcional. Mínimo 2 y máximo 100 caracteres." error={errors.laboral?.empresa?.message} maxLength={100} {...register('laboral.empresa')} />
            <Controller
              name="laboral.ingresoMensual"
              control={control}
              render={({ field }) => (
                <Select
                  label="Ingreso mensual (MXN)"
                  required
                  options={INCOME_RANGE_OPTIONS}
                  value={Number.isFinite(field.value) ? String(field.value) : ''}
                  onChange={(e) => field.onChange(e.target.value === '' ? Number.NaN : Number(e.target.value))}
                  onBlur={field.onBlur}
                  name={field.name}
                  ref={field.ref}
                  error={errors.laboral?.ingresoMensual?.message}
                />
              )}
            />
          </Grid>
        )}

        {step === 5 && (
          <Grid>
            <div className="sm:col-span-2">
              <Input
                label="Usuario"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                hint="De 4 a 50 caracteres (sin espacios ni acentos)."
                error={errors.seguridad?.username?.message}
                maxLength={50}
                {...register('seguridad.username', { onBlur: () => { void verifyUsernameAvailability(); } })}
              />
            </div>
            <Input label="Contraseña" type="password" autoComplete="new-password" required hint={PASSWORD_HINT} error={errors.seguridad?.password?.message} maxLength={72} {...register('seguridad.password')} />
            <Input label="Confirmar contraseña" type="password" autoComplete="new-password" required error={errors.confirmPassword?.message} maxLength={72} {...register('confirmPassword')} />
          </Grid>
        )}

        {registration.isError && <Alert tone="danger" title="No pudimos completar el registro">{errorMessage(registration.error)}</Alert>}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          {step > 0 ? (
            <Button variant="secondary" onClick={() => setStep((s) => s - 1)} disabled={registration.isPending || checkingAvailability}>
              Atrás
            </Button>
          ) : (
            <span />
          )}
          <Button type="submit" loading={registration.isPending || checkingAvailability}>
            {isLast ? (registration.isPending ? 'Creando cuenta…' : 'Crear cuenta') : 'Siguiente'}
          </Button>
        </div>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        ¿Ya tienes cuenta?{' '}
        <Link to="/login" className="font-semibold text-brand-700 hover:underline">
          Inicia sesión
        </Link>
      </p>
    </AuthShell>
  );
}
