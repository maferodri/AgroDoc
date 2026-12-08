/**
 * Documento: raíz de la app web.
 * Compone el tema, React Query (requerido por los hooks de auth) y el router.
 * Si cualquier petición responde 401 (token expirado), se limpia la sesión y
 * los guards redirigen al login.
 */
import { useState } from 'react';
import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { useAuthStore } from '@agrodoc/features';
import { ThemeProvider } from '@agrodoc/ui';
import { light } from '@agrodoc/tokens';
import AppRouter from './router/AppRouter';

/** Cierra la sesión ante un 401 para que ProtectedRoute mande al login. */
function handleUnauthorized(error) {
  if (error?.isUnauthorized || error?.status === 401) {
    useAuthStore.getState().clearSession();
  }
}

export default function App() {
  // Se crea una sola instancia por montaje para no perder la caché en renders.
  const [queryClient] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({ onError: handleUnauthorized }),
        mutationCache: new MutationCache({ onError: handleUnauthorized }),
        defaultOptions: {
          queries: {
            // Un 401 no se reintenta: la sesión ya no sirve.
            retry: (failureCount, error) =>
              !error?.isUnauthorized && failureCount < 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <ThemeProvider theme={light}>
      <QueryClientProvider client={queryClient}>
        <AppRouter />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
