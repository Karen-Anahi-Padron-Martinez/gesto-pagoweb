import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ErrorState } from './States';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/** Captura errores de renderizado para que una pantalla rota no deje la app en blanco. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Solo en desarrollo y sin datos de la operación
    if (import.meta.env.DEV) {
      console.error('Error de renderizado', error.name, info.componentStack);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto max-w-lg p-6">
          <ErrorState
            title="Algo salió mal"
            message="Ocurrió un error inesperado en la pantalla. Puedes volver a intentarlo."
            onRetry={() => window.location.assign('/catalogo')}
          />
        </div>
      );
    }
    return this.props.children;
  }
}
