import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Button } from './Button';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-2 text-sm font-medium ${isActive ? 'bg-brand-50 text-brand-800' : 'text-slate-700 hover:bg-slate-100'}`;

export function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
        Saltar al contenido
      </a>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <NavLink to="/catalogo" className="flex items-center gap-2 font-bold text-brand-800">
            <img src="/favicon.svg" alt="" className="size-7" />
            Gesto Pago
          </NavLink>
          <nav aria-label="Principal" className="flex items-center gap-1">
            <NavLink to="/catalogo" className={linkClass}>
              Catálogo
            </NavLink>
            <NavLink to="/historial" className={linkClass}>
              Historial
            </NavLink>
            <NavLink to="/perfil" className={linkClass}>
              Perfil
            </NavLink>
            <Button variant="ghost" onClick={() => logout.mutate()} loading={logout.isPending}>
              Cerrar sesión
            </Button>
          </nav>
        </div>
        {user && (
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 px-4 pb-2 text-xs text-slate-500">
            <p className="truncate">
              Hola, <span className="font-medium text-slate-700">{user.nombre}</span>
            </p>
          </div>
        )}
      </header>
      <main id="contenido" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <Outlet />
      </main>
      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        Gesto Pago · Pagos procesados por Gestopago
      </footer>
    </div>
  );
}
