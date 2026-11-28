import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { loginCodeFormSchema, loginFormSchema, type LoginChallenge, type LoginCodeForm, type LoginForm } from '../models/auth';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { errorMessage } from '../utils/errors';
import { digitsOnly } from '../utils/sanitize';
import { AuthShell } from './AuthShell';

interface LoginLocationState {
  registeredUsername?: string;
  passwordReset?: boolean;
}

export default function LoginPage() {
  const location = useLocation();
  const state = (location.state ?? {}) as LoginLocationState;
  const { login, verifyLogin, endReason } = useAuth();
  // Credenciales del paso 1 solo en memoria, para poder reenviar el código; nunca se persisten
  const [pending, setPending] = useState<{ credentials: LoginForm; challenge: LoginChallenge } | null>(null);

  const onCredentials = (form: LoginForm) =>
    login.mutate(form, { onSuccess: (challenge) => setPending({ credentials: form, challenge }) });

  if (pending) {
    return (
      <CodeStep
        challenge={pending.challenge}
        resending={login.isPending}
        resendError={login.isError ? errorMessage(login.error) : null}
        onResend={() => login.mutate(pending.credentials, { onSuccess: (challenge) => setPending({ ...pending, challenge }) })}
        onBack={() => {
          setPending(null);
          login.reset();
          verifyLogin.reset();
        }}
        verify={verifyLogin}
      />
    );
  }

  return (
    <AuthShell title="Inicia sesión" subtitle="Usa las mismas credenciales de la app móvil.">
      <div className="mb-4 flex flex-col gap-3">
        {state.registeredUsername && (
          <Alert tone="success" title="Registro completado">
            Ya puedes iniciar sesión con tu usuario.
          </Alert>
        )}
        {state.passwordReset && (
          <Alert tone="success" title="Contraseña actualizada">
            Inicia sesión con tu nueva contraseña.
          </Alert>
        )}
        {endReason === 'expired' && !login.isError && (
          <Alert tone="warning" title="Tu sesión expiró">
            Por seguridad cerramos tu sesión. Vuelve a iniciarla para continuar.
          </Alert>
        )}
        {login.isError && <Alert tone="danger">{errorMessage(login.error)}</Alert>}
      </div>

      <CredentialsForm defaultUsername={state.registeredUsername ?? ''} loading={login.isPending} onSubmit={onCredentials} />

      <p className="mt-6 text-center text-sm text-slate-600">
        ¿No tienes cuenta?{' '}
        <Link to="/registro" className="font-semibold text-brand-700 hover:underline">
          Regístrate
        </Link>
      </p>
    </AuthShell>
  );
}

function CredentialsForm({
  defaultUsername,
  loading,
  onSubmit,
}: {
  defaultUsername: string;
  loading: boolean;
  onSubmit: (form: LoginForm) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { username: defaultUsername, password: '' },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <Input
        label="Usuario"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={50}
        hint="Máximo 50 caracteres."
        required
        error={errors.username?.message}
        {...register('username')}
      />
      <div className="flex flex-col gap-1">
        <Input
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          maxLength={50}
          hint="Máximo 50 caracteres."
          required
          error={errors.password?.message}
          {...register('password')}
        />
        <Link to="/recuperar" className="self-end text-sm font-medium text-brand-700 hover:underline">
          ¿Olvidaste tu contraseña?
        </Link>
      </div>
      <Button type="submit" fullWidth loading={loading}>
        {loading ? 'Verificando…' : 'Continuar'}
      </Button>
    </form>
  );
}

function CodeStep({
  challenge,
  verify,
  resending,
  resendError,
  onResend,
  onBack,
}: {
  challenge: LoginChallenge;
  verify: ReturnType<typeof useAuth>['verifyLogin'];
  resending: boolean;
  resendError: string | null;
  onResend: () => void;
  onBack: () => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginCodeForm>({ resolver: zodResolver(loginCodeFormSchema), defaultValues: { codigo: '' } });

  // Al guardar la sesión, PublicOnlyRoute redirige a la ruta solicitada
  const onSubmit = ({ codigo }: LoginCodeForm) => verify.mutate({ username: challenge.username, codigo });
  const isGoogle = challenge.metodo2fa === 'GOOGLE_AUTHENTICATOR';

  return (
    <AuthShell
      title="Verifica que eres tú"
      subtitle={
        isGoogle
          ? 'Abre tu app Google Authenticator e ingresa el código de 6 dígitos.'
          : `Enviamos un código de 6 dígitos a ${challenge.correoEnmascarado ?? 'tu correo registrado'}.`
      }
    >
      <div className="mb-4 flex flex-col gap-3">
        {verify.isError && <Alert tone="danger">{errorMessage(verify.error)}</Alert>}
        {resendError && <Alert tone="danger">{resendError}</Alert>}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <Input
          label={isGoogle ? 'Código de Google Authenticator' : 'Código de verificación'}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          autoFocus
          required
          hint={
            isGoogle
              ? 'El código cambia cada 30 segundos en Google Authenticator.'
              : 'El código vence en 5 minutos y solo se puede usar una vez.'
          }
          className="text-center text-lg tracking-[0.5em]"
          error={errors.codigo?.message}
          {...register('codigo', { setValueAs: (v: string) => digitsOnly(v) })}
        />
        <Button type="submit" fullWidth loading={verify.isPending}>
          {verify.isPending ? 'Verificando…' : 'Entrar'}
        </Button>
      </form>

      <div className="mt-4 flex flex-wrap justify-between gap-2">
        <Button variant="ghost" onClick={onBack} disabled={verify.isPending}>
          Cambiar usuario
        </Button>
        {!isGoogle && (
          <Button variant="ghost" onClick={onResend} loading={resending} disabled={verify.isPending}>
            Reenviar código
          </Button>
        )}
      </div>
    </AuthShell>
  );
}
