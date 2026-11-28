import { useState, type FormEvent, type ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useActivateGoogle2FA, useChangePassword, useDeactivateGoogle2FA, useProfile, useStartGoogle2FA, useUpdateProfile } from '../hooks/useProfile';
import { mergeUniqueOptions, useColonias, useMunicipalities, useOnboardingCatalogs, usePostalCodeAutofill } from '../hooks/useRegister';
import { changePasswordFormSchema, type ChangePasswordForm } from '../models/auth';
import { profileFormSchema, type Google2FASetup, type Profile, type ProfileForm } from '../models/profile';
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
    mode: 'onChange',
  });

  const postalCodeValue = watch('domicilio.codigoPostal');
  const estadoValue = watch('domicilio.estado');
  const municipioValue = watch('domicilio.municipio');
  const municipalities = useMunicipalities(estadoValue);
  const coloniasQuery = useColonias(estadoValue, municipioValue);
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
  const coloniaOptions = mergeUniqueOptions(postalLookup.colonias, coloniasQuery.data);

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
        <Input label="Nombre" autoComplete="given-name" maxLength={50} required hint="Solo letras, mínimo 3 y máximo 50 caracteres." onInput={onLettersInput} error={errors.nombre?.message} {...register('nombre')} />
        <Input label="Segundo nombre (opcional)" autoComplete="additional-name" maxLength={50} hint="Opcional. Solo letras, mínimo 3 y máximo 50 caracteres." onInput={onLettersInput} error={errors.segundoNombre?.message} {...register('segundoNombre')} />
        <Input label="Apellido paterno" autoComplete="family-name" maxLength={50} required hint="Solo letras, mínimo 3 y máximo 50 caracteres." onInput={onLettersInput} error={errors.apellidoPaterno?.message} {...register('apellidoPaterno')} />
        <Input label="Apellido materno" maxLength={50} required hint="Solo letras, mínimo 3 y máximo 50 caracteres." onInput={onLettersInput} error={errors.apellidoMaterno?.message} {...register('apellidoMaterno')} />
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
              options={coloniaOptions}
              loading={postalLookup.isLoading || coloniasQuery.isFetching}
              placeholder={coloniaOptions.length > 0 ? 'Selecciona o escribe tu colonia' : 'Nombre de tu colonia'}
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

function Google2FACard({ enabled }: { enabled: boolean }) {
  const start = useStartGoogle2FA();
  const activate = useActivateGoogle2FA();
  const deactivate = useDeactivateGoogle2FA();

  const [setup, setSetup] = useState<Google2FASetup | null>(null);
  const [code, setCode] = useState('');
  const [showDisable, setShowDisable] = useState(false);
  const [disablePassword, setDisablePassword] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const onStart = () => {
    setNotice(null);
    activate.reset();
    start.mutate(undefined, {
      onSuccess: (data) => {
        setSetup(data);
        setCode('');
      },
    });
  };

  const onActivate = (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) return;
    activate.mutate(code, {
      onSuccess: () => {
        setSetup(null);
        setCode('');
        setNotice('Google Authenticator quedó activado. Úsalo para iniciar sesión y autorizar tus pagos.');
      },
    });
  };

  const onDeactivate = (e: FormEvent) => {
    e.preventDefault();
    if (!disablePassword || !/^\d{6}$/.test(disableCode)) return;
    deactivate.mutate(
      { passwordActual: disablePassword, codigo: disableCode },
      {
        onSuccess: () => {
          setShowDisable(false);
          setDisablePassword('');
          setDisableCode('');
          setNotice('Google Authenticator fue desactivado. Tus códigos volverán a enviarse por correo.');
        },
      },
    );
  };

  const copySecret = async () => {
    if (!setup?.secreto) return;
    try {
      await navigator.clipboard.writeText(setup.secreto);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // El usuario puede copiar manualmente el texto visible
    }
  };

  return (
    <Card
      title="Verificación en dos pasos (Google Authenticator)"
      actions={
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            enabled ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-600'
          }`}
        >
          {enabled ? 'Activado' : 'Desactivado'}
        </span>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm text-slate-600">
          Vincula Google Authenticator para generar códigos temporales de 6 dígitos al iniciar sesión y autorizar pagos sin esperar correos.
        </p>

        {notice && <Alert tone="success">{notice}</Alert>}
        {start.isError && <Alert tone="danger">{errorMessage(start.error)}</Alert>}
        {activate.isError && <Alert tone="danger">{errorMessage(activate.error)}</Alert>}
        {deactivate.isError && <Alert tone="danger">{errorMessage(deactivate.error)}</Alert>}

        {!enabled && !setup && (
          <Button variant="secondary" onClick={onStart} loading={start.isPending} className="self-start">
            Activar Google Authenticator
          </Button>
        )}

        {!enabled && setup && (
          <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm font-medium text-slate-800">
              1. Escanea este código QR con la app Google Authenticator:
            </p>
            <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
              <img
                src={setup.qrCodeDataUrl}
                alt="Código QR para Google Authenticator"
                className="size-48 rounded-lg border border-slate-200 bg-white p-2"
              />
              <div className="flex flex-1 flex-col gap-2 text-sm text-slate-600">
                <p>¿No puedes escanear el QR? Ingresa esta clave manual en Google Authenticator:</p>
                <div className="flex flex-wrap items-center gap-2">
                  <code className="rounded bg-white px-2.5 py-1.5 font-mono text-sm font-semibold tracking-wider text-slate-900 ring-1 ring-slate-200">
                    {setup.secreto}
                  </code>
                  <Button variant="ghost" onClick={() => { void copySecret(); }}>
                    {copied ? 'Copiada' : 'Copiar clave'}
                  </Button>
                </div>
              </div>
            </div>

            <form onSubmit={onActivate} noValidate className="flex flex-col gap-3 border-t border-slate-200 pt-4">
              <Input
                label="2. Código de 6 dígitos de Google Authenticator"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(digitsOnly(e.target.value))}
                placeholder="000000"
                className="max-w-xs text-center font-mono text-lg tracking-[0.4em]"
              />
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={code.length !== 6} loading={activate.isPending}>
                  Confirmar y activar
                </Button>
                <Button variant="secondary" onClick={() => setSetup(null)} disabled={activate.isPending}>
                  Cancelar
                </Button>
              </div>
            </form>
          </div>
        )}

        {enabled && !showDisable && (
          <Button
            variant="secondary"
            onClick={() => {
              setNotice(null);
              deactivate.reset();
              setShowDisable(true);
            }}
            className="self-start"
          >
            Desactivar Google Authenticator
          </Button>
        )}

        {enabled && showDisable && (
          <form onSubmit={onDeactivate} noValidate className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm text-slate-700">
              Para desactivar Google Authenticator confirma tu contraseña actual y el código vigente de la app.
            </p>
            <Input
              label="Contraseña actual"
              type="password"
              autoComplete="current-password"
              required
              value={disablePassword}
              onChange={(e) => setDisablePassword(e.target.value)}
            />
            <Input
              label="Código de Google Authenticator"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              value={disableCode}
              onChange={(e) => setDisableCode(digitsOnly(e.target.value))}
              className="max-w-xs text-center font-mono text-lg tracking-[0.4em]"
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={!disablePassword || disableCode.length !== 6} loading={deactivate.isPending}>
                Confirmar desactivación
              </Button>
              <Button variant="secondary" onClick={() => setShowDisable(false)} disabled={deactivate.isPending}>
                Cancelar
              </Button>
            </div>
          </form>
        )}
      </div>
    </Card>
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

      {profile.isSuccess && <Google2FACard enabled={Boolean(profile.data.google2faHabilitado)} />}

      <ChangePasswordCard />
    </div>
  );
}
