import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { usePasswordRecovery } from '../hooks/useAuth';
import {
  recoveryRequestFormSchema,
  recoveryResetFormSchema,
  type RecoveryRequestForm,
  type RecoveryResetForm,
} from '../models/auth';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { PASSWORD_HINT } from '../models/validation';
import { errorMessage } from '../utils/errors';
import { digitsOnly } from '../utils/sanitize';
import { AuthShell } from './AuthShell';

export default function RecoverPasswordPage() {
  const navigate = useNavigate();
  const { request, reset } = usePasswordRecovery();
  const [identificador, setIdentificador] = useState<string | null>(null);

  const requestForm = useForm<RecoveryRequestForm>({
    resolver: zodResolver(recoveryRequestFormSchema),
    defaultValues: { identificador: '' },
  });
  const resetForm = useForm<RecoveryResetForm>({
    resolver: zodResolver(recoveryResetFormSchema),
    defaultValues: { codigo: '', nuevaPassword: '', confirmPassword: '' },
  });

  const onRequest = ({ identificador: value }: RecoveryRequestForm) =>
    request.mutate(value, { onSuccess: () => setIdentificador(value) });

  const onReset = (form: RecoveryResetForm) => {
    if (!identificador) return;
    reset.mutate(
      { identificador, codigo: form.codigo, nuevaPassword: form.nuevaPassword },
      { onSuccess: () => navigate('/login', { replace: true, state: { passwordReset: true } }) },
    );
  };

  const backToLogin = (
    <p className="mt-6 text-center text-sm text-slate-600">
      ¿La recordaste?{' '}
      <Link to="/login" className="font-semibold text-brand-700 hover:underline">
        Inicia sesión
      </Link>
    </p>
  );

  if (!identificador) {
    const { register, handleSubmit, formState } = requestForm;
    return (
      <AuthShell title="Recupera tu contraseña" subtitle="Te enviaremos un código a tu correo registrado.">
        {request.isError && (
          <div className="mb-4">
            <Alert tone="danger">{errorMessage(request.error)}</Alert>
          </div>
        )}
        <form onSubmit={handleSubmit(onRequest)} noValidate className="flex flex-col gap-4">
          <Input
            label="Usuario o correo electrónico"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            error={formState.errors.identificador?.message}
            {...register('identificador')}
          />
          <Button type="submit" fullWidth loading={request.isPending}>
            {request.isPending ? 'Enviando…' : 'Enviar código'}
          </Button>
        </form>
        {backToLogin}
      </AuthShell>
    );
  }

  const { register, handleSubmit, formState } = resetForm;
  return (
    <AuthShell title="Crea una nueva contraseña" subtitle="Si los datos corresponden a una cuenta, te enviamos un código de 6 dígitos al correo registrado.">
      <div className="mb-4 flex flex-col gap-3">
        {reset.isError && <Alert tone="danger">{errorMessage(reset.error)}</Alert>}
        {request.isError && <Alert tone="danger">{errorMessage(request.error)}</Alert>}
      </div>
      <form onSubmit={handleSubmit(onReset)} noValidate className="flex flex-col gap-4">
        <Input
          label="Código de verificación"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          autoFocus
          required
          className="text-center text-lg tracking-[0.5em]"
          error={formState.errors.codigo?.message}
          {...register('codigo', { setValueAs: (v: string) => digitsOnly(v) })}
        />
        <Input
          label="Nueva contraseña"
          type="password"
          autoComplete="new-password"
          required
          hint={PASSWORD_HINT}
          error={formState.errors.nuevaPassword?.message}
          {...register('nuevaPassword')}
        />
        <Input
          label="Confirmar contraseña"
          type="password"
          autoComplete="new-password"
          required
          error={formState.errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <Button type="submit" fullWidth loading={reset.isPending}>
          {reset.isPending ? 'Guardando…' : 'Guardar contraseña'}
        </Button>
      </form>
      <div className="mt-4 flex flex-wrap justify-between gap-2">
        <Button
          variant="ghost"
          onClick={() => {
            setIdentificador(null);
            reset.reset();
          }}
        >
          Cambiar usuario
        </Button>
        <Button variant="ghost" loading={request.isPending} onClick={() => request.mutate(identificador)}>
          Reenviar código
        </Button>
      </div>
      {backToLogin}
    </AuthShell>
  );
}
