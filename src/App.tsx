import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppRouter } from './routes/AppRouter';
import { AppError } from './utils/errors';

/** Reintentos solo ante fallas transitorias; nunca ante errores de negocio ni de sesión. */
const RETRYABLE = new Set(['network', 'timeout', 'server']);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => failureCount < 2 && error instanceof AppError && RETRYABLE.has(error.kind),
      refetchOnWindowFocus: false,
    },
    // Las mutaciones (pagos) jamás se reintentan automáticamente
    mutations: { retry: false },
  },
});

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AppRouter />
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
