import { useState, type FormEvent, type ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useChangePassword, useProfile, useUpdateProfile } from '../hooks/useProfile';
import { useMunicipalities, useOnboardingCatalogs, usePostalCodeAutofill } from '../hooks/useRegister';
import { changePasswordFormSchema, type ChangePasswordForm } from '../models/auth';
import { profileFormSchema, type Profile, type ProfileForm } from '../models/profile';
import type { CatalogItem } from '../models/register';
import { INCOME_RANGE_OPTIONS, incomeToRangeValue, PASSWORD_HINT } from '../models/validation';
import { Alert } from '../components/Alert';
import { BalanceCard } from '../components/BalanceCard';
import { Button } from '../components/Button';
import { Card, DetailList } from '../components/Card';
import { Combobox, Input, Select } from '../components/Input';
import { Loader, Skeleton } from '../components/Loader';
import { ErrorState } from '../components/States';
import { errorMessage } from '../utils/errors';
import { formatDate, initials, maskTail } from '../utils/format';
import { digitsOnly, lettersOnly } from '../utils/sanitize';

const onLettersInput = (e: FormEvent<HTMLInputElement>) => {
  e.currentTarget.value = lettersOnly(e.currentTarget.value);
};
const onDigitsInput = (e: FormEvent<HTMLInputElement>) => {
  e.currentTarget.value = digitsOnly(e.currentTarget.value);
};

function address(p: Profile): string | null {
  const d = p.domicilio;
  if (!d) return null;
  const street = [d.calle, d.numeroExterior, d.numeroInterior ? `Int. ${d.numeroInterior}` : null].filter(Boolean).join(' ');
  return [street, d.colonia, d.municipio, d.estado, d.codigoPostal ? `C.P. ${d.codigoPostal}` : null].filter(Boolean).join(', ') || null;
}

const toOptions = (items: CatalogItem[]) => items.map((i) => ({ value: i.codigo, label: i.descripcion }));

function toFormValues(p: Profile): ProfileForm {
  const e = p.datosEditables;
  const d = e?.domicilio;
  const range = incomeToRangeValue(e?.ingresoMensual);
  return {
    nombre: e?.nombre ?? '',
    segundoNombre: e?.segundoNombre ?? '',
    apellidoPaterno: e?.apellidoPaterno ?? '',
    apellidoMaterno: e?.apellidoMaterno ?? '',
    fechaNacimiento: e?.fechaNacimiento ?? '',
    sexo: e?.sexo ?? '',
    nacionalidad: e?.nacionalidad ?? '',
    estadoCivil: e?.estadoCivil ?? '',
    correo: e?.correo ?? p.correo ?? '',
    telefonoMovil: e?.telefonoMovil ?? '',
    telefonoAlternativo: e?.telefonoAlternativo ?? '',
    domicilio: {
      calle: d?.calle ?? '',
      numeroExterior: d?.numeroExterior ?? '',
      numeroInterior: d?.numeroInterior ?? '',
      colonia: d?.colonia ?? '',
      municipio: d?.municipio ?? '',
      estado: d?.estado ?? '',
      codigoPostal: d?.codigoPostal ?? '',
      pais: d?.pais ?? '',
    },
    ocupacion: e?.ocupacion ?? '',
    empresa: e?.empresa ?? '',
    ingresoMensual: range ? Number(range) : Number.NaN,
  };
}

function Fieldset({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-5 sm:grid-cols-2">
      <legend className="pr-2 text-sm font-semibold tracking-wide text-brand-800 uppercase">{legend}</legend>
      {children}
    </fieldset>
  );
}

function EditProfileForm({ profile, onCancel, onSaved }: { profile: Profile; onCancel: () => void; onSaved: () => void }) {
  const catalogs = useOnboardingCatalogs();
  const update = useUpdateProfile();
  const curp = profile.curp ?? '';
  const currentEmail = profile.correo ?? '';

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileFormSchema()),
    defaultValues: toFormValues(profile),
    mode: 'onTouched',
  });

  const postalCodeValue = watch('domicilio.codigoPostal');
  const estadoValue = watch('domicilio.estado');
  const municipalities = useMunicipalities(estadoValue);
  const postalLookup = usePostalCodeAutofill({
    postalCode: postalCodeValue,
    catalogs: catalogs.data,
    initialPostalCode: profile.datosEditables?.domicilio?.codigoPostal ?? '',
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

  if (catalogs.isPending) return <Loader label="Cargando formulario…" />;
  if (catalogs.isError) {
    return <ErrorState message={errorMessage(catalogs.error)} onRetry={() => catalogs.refetch()} retrying={catalogs.isFetching} />;
  }
  const c = catalogs.data;
  const digits = { setValueAs: (v: string) => digitsOnly(v) };

  const onSubmit = (form: ProfileForm) => update.mutate({ ...form, correo: currentEmail }, { onSuccess: onSaved });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
      <Alert tone="info">Tu CURP, RFC y correo electrónico no se pueden modificar. Si hay un error en ellos, comunícate con nosotros.</Alert>

      <Fieldset legend="Datos personales">
        <Input label="Nombre" autoComplete="given-name" maxLength={50} required hint="Solo letras, máximo 50 caracteres." onInput={onLettersInput} error={errors.nombre?.message} {...register('nombre')} />
        <Input label="Segundo nombre (opcional)" autoComplete="additional-name" maxLength={50} hint="Solo letras, máximo 50 caracteres." onInput={onLettersInput} error={errors.segundoNombre?.message} {...register('segundoNombre')} />
        <Input label="Apellido paterno" autoComplete="family-name" maxLength={50} required hint="Solo letras, máximo 50 caracteres." onInput={onLettersInput} error={errors.apellidoPaterno?.message} {...register('apellidoPaterno')} />
        <Input label="Apellido materno" maxLength={50} required hint="Solo letras, máximo 50 caracteres." onInput={onLettersInput} error={errors.apellidoMaterno?.message} {...register('apellidoMaterno')} />
        <Input label="Fecha de nacimiento" type="date" autoComplete="bday" required error={errors.fechaNacimiento?.message} {...register('fechaNacimiento')} />
        <Select label="Sexo" required options={toOptions(c.sexos)} error={errors.sexo?.message} {...register('sexo')} />
        <Select label="Nacionalidad" required options={toOptions(c.nacionalidades)} error={errors.nacionalidad?.message} {...register('nacionalidad')} />
        <Select label="Estado civil" required options={toOptions(c.estadosCiviles)} error={errors.estadoCivil?.message} {...register('estadoCivil')} />
        <Input label="CURP" value={curp} disabled readOnly hint="No se puede modificar." />
        <Input label="RFC" value={profile.rfc ?? ''} disabled readOnly hint="No se puede modificar." />
      </Fieldset>

      <Fieldset legend="Contacto">
        <div className="sm:col-span-2">
          <Input label="Correo electrónico" type="email" value={currentEmail} disabled readOnly hint="No se puede modificar." />
        </div>
        <Input label="Teléfono móvil" type="tel" inputMode="numeric" maxLength={10} autoComplete="tel-national" required onInput={onDigitsInput} error={errors.telefonoMovil?.message} {...register('telefonoMovil', digits)} />
        <Input label="Teléfono alternativo (opcional)" type="tel" inputMode="numeric" maxLength={10} onInput={onDigitsInput} error={errors.telefonoAlternativo?.message} {...register('telefonoAlternativo', digits)} />
      </Fieldset>

      <Fieldset legend="Domicilio">
        <Input
          label="Código postal"
          inputMode="numeric"
          maxLength={5}
          autoComplete="postal-code"
          required
          onInput={onDigitsInput}
          hint={postalLookup.hint ?? 'Al cambiar el CP se completan estado, municipio y país.'}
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
              options={postalLookup.colonias}
              placeholder={postalLookup.colonias.length > 0 ? 'Selecciona o escribe tu colonia' : 'Nombre de tu colonia'}
              error={errors.domicilio?.colonia?.message}
            />
          )}
        />
        <Input label="Calle" autoComplete="address-line1" maxLength={100} required hint="Máximo 100 caracteres." error={errors.domicilio?.calle?.message} {...register('domicilio.calle')} />
        <Input label="Núm. exterior" maxLength={20} required error={errors.domicilio?.numeroExterior?.message} {...register('domicilio.numeroExterior')} />
        <Input label="Núm. interior (opcional)" maxLength={20} error={errors.domicilio?.numeroInterior?.message} {...register('domicilio.numeroInterior')} />
      </Fieldset>

      <Fieldset legend="Trabajo">
        <Select label="Ocupación" required options={toOptions(c.ocupaciones)} error={errors.ocupacion?.message} {...register('ocupacion')} />
        <Input label="Empresa (opcional)" autoComplete="organization" maxLength={100} hint="Opcional. Mínimo 2 y máximo 100 caracteres." error={errors.empresa?.message} {...register('empresa')} />
        <Controller
          name="ingresoMensual"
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
              error={errors.ingresoMensual?.message}
            />
          )}
        />
      </Fieldset>

      {update.isError && <Alert tone="danger" title="No pudimos guardar tus cambios">{errorMessage(update.error)}</Alert>}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel} disabled={update.isPending}>
          Cancelar
        </Button>
        <Button type="submit" loading={update.isPending} disabled={!isDirty}>
          Guardar cambios
        </Button>
      </div>
    </form>
  );
}

function ChangePasswordCard() {
  const change = useChangePassword();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordForm>({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: { passwordActual: '', nuevaPassword: '', confirmPassword: '' },
  });

  const onSubmit = (form: ChangePasswordForm) =>
    change.mutate({ passwordActual: form.passwordActual, nuevaPassword: form.nuevaPassword }, { onSuccess: () => reset() });

  return (
    <Card title="Cambiar contraseña">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        {change.isSuccess && <Alert tone="success">Tu contraseña se actualizó. Úsala en tu próximo inicio de sesión.</Alert>}
        {change.isError && <Alert tone="danger">{errorMessage(change.error)}</Alert>}
        <Input label="Contraseña actual" type="password" autoComplete="current-password" required error={errors.passwordActual?.message} {...register('passwordActual')} />
        <Input label="Nueva contraseña" type="password" autoComplete="new-password" maxLength={72} required hint={PASSWORD_HINT} error={errors.nuevaPassword?.message} {...register('nuevaPassword')} />
        <Input label="Confirmar contraseña" type="password" autoComplete="new-password" maxLength={72} required error={errors.confirmPassword?.message} {...register('confirmPassword')} />
        <Button type="submit" loading={change.isPending} className="self-start">
          Guardar contraseña
        </Button>
      </form>
    </Card>
  );
}

export default function ProfilePage() {
  const profile = useProfile();
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-slate-900">Mi perfil</h1>

      <BalanceCard />

      {saved && !editing && <Alert tone="success">Tus datos se actualizaron.</Alert>}

      {profile.isPending ? (
        <Card>
          <Skeleton className="h-40 w-full" />
        </Card>
      ) : profile.isError ? (
        <ErrorState message={errorMessage(profile.error)} onRetry={() => profile.refetch()} retrying={profile.isFetching} />
      ) : editing ? (
        <Card title="Editar mis datos">
          <EditProfileForm
            profile={profile.data}
            onCancel={() => setEditing(false)}
            onSaved={() => {
              setEditing(false);
              setSaved(true);
            }}
          />
        </Card>
      ) : (
        <Card
          actions={
            <Button
              variant="secondary"
              onClick={() => {
                setSaved(false);
                setEditing(true);
              }}
            >
              Editar datos
            </Button>
          }
        >
          <div className="mb-4 flex items-center gap-4">
            <span
              aria-hidden="true"
              className="flex size-14 shrink-0 items-center justify-center rounded-full bg-brand-100 text-lg font-bold text-brand-800"
            >
              {initials(profile.data.nombreCompleto ?? profile.data.username)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold text-slate-900">{profile.data.nombreCompleto ?? profile.data.username}</p>
              <p className="text-sm text-slate-500">@{profile.data.username}</p>
            </div>
          </div>
          <DetailList
            items={[
              { label: 'Correo', value: profile.data.correo },
              { label: 'Teléfono móvil', value: profile.data.telefonoMovil },
              { label: 'Teléfono alternativo', value: profile.data.telefonoAlternativo },
              { label: 'Fecha de nacimiento', value: formatDate(profile.data.fechaNacimiento) },
              { label: 'CURP', value: profile.data.curp },
              { label: 'RFC', value: profile.data.rfc },
              { label: 'Domicilio', value: address(profile.data) },
              { label: 'Ocupación', value: profile.data.ocupacion },
              { label: 'Empresa', value: profile.data.empresa },
              { label: 'Cuenta', value: maskTail(profile.data.numeroCuenta) },
              { label: 'Cliente desde', value: formatDate(profile.data.fechaRegistro) },
            ]}
          />
        </Card>
      )}

      <ChangePasswordCard />
    </div>
  );
}
