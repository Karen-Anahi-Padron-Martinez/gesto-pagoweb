import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSessionStore } from '../store/session.store';
import { usePaymentFlowStore } from '../store/payment-flow.store';
import { safeInternalPath } from '../utils/sanitize';

/** Rutas privadas: sin sesión se redirige a /login recordando a dónde se quería ir. */
export function PrivateRoute() {
  const session = useSessionStore((s) => s.session);
  const location = useLocation();
  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}

/**
 * Login y registro no tienen sentido con una sesión abierta. Al iniciar sesión, este guard hace la
 * redirección (a la ruta interna que se pidió originalmente, si la hay).
 */
export function PublicOnlyRoute() {
  const session = useSessionStore((s) => s.session);
  const location = useLocation();
  const from = (location.state as { from?: unknown } | null)?.from;
  return session ? <Navigate to={safeInternalPath(from)} replace /> : <Outlet />;
}

/** Captura de referencia: requiere un servicio elegido en el catálogo. */
export function RequireProduct({ children }: { children: ReactNode }) {
  const product = usePaymentFlowStore((s) => s.product);
  return product ? <>{children}</> : <Navigate to="/catalogo" replace />;
}

/**
 * Confirmación: solo con una referencia validada por el backend. Si la operación ya terminó
 * (validación consumida), se manda al resultado en lugar de permitir un segundo envío.
 */
export function RequireValidatedReference({ children }: { children: ReactNode }) {
  const validation = usePaymentFlowStore((s) => s.validation);
  const outcome = usePaymentFlowStore((s) => s.outcome);
  const product = usePaymentFlowStore((s) => s.product);
  if (validation) return <>{children}</>;
  if (outcome) return <Navigate to="/pagar/resultado" replace />;
  return <Navigate to={product ? '/pagar/referencia' : '/catalogo'} replace />;
}

export function RequireOutcome({ children }: { children: ReactNode }) {
  const outcome = usePaymentFlowStore((s) => s.outcome);
  return outcome ? <>{children}</> : <Navigate to="/catalogo" replace />;
}
