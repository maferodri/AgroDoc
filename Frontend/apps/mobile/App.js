/**
 * Documento: raíz de la app móvil.
 * Compone el tema claro, React Query y la navegación raíz por sesión. En web,
 * centra la app en un ancho de teléfono y prepara el viewport para safe areas.
 */
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@agrodoc/ui';
import { light } from '@agrodoc/tokens';
import RootNavigator from './src/navigation/RootNavigator';
import { ensureViewportFit, ensureModalFrame, webContentStyle, webRootStyle } from './src/config/webLayout';

export default function App() {
  // Se crea una sola instancia por montaje para conservar la caché de auth.
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: 1 },
        },
      })
  );

  // Solo afecta a web: habilita env(safe-area-inset-*) en iOS y limita los
  // modales al ancho de teléfono.
  useEffect(() => {
    ensureViewportFit();
    ensureModalFrame();
  }, []);

  return (
    <ThemeProvider theme={light}>
      <QueryClientProvider client={queryClient}>
        {/* En web: columna a pantalla completa (outer) + ancho de teléfono (inner).
            En nativo ambos estilos son null y no cambia nada. */}
        <View style={webRootStyle}>
          <View style={webContentStyle}>
            <RootNavigator />
          </View>
        </View>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
