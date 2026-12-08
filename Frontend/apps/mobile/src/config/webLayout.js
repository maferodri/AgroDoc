/**
 * Documento: ajustes de presentación web de la app móvil.
 * Centra la app en un ancho de teléfono en escritorio y habilita las safe areas
 * con CSS env(). En nativo los valores son `null` y no cambia nada.
 */
import { Platform } from 'react-native';

/** Ancho máximo del contenedor en escritorio (equivalente a un teléfono). */
export const WEB_MAX_WIDTH = 480;

/**
 * Contenedor exterior en web: columna a pantalla completa que centra la app.
 * `#root` es un flex row; por eso este contenedor fuerza columna y `alignItems`
 * para centrar en horizontal sin romper el alto (usar `alignSelf: center` en un
 * flex row colapsaba la altura y dejaba pantallas absolutas en blanco).
 * En nativo es `null`.
 */
export const webRootStyle =
    Platform.OS === 'web'
        ? {
              flex: 1,
              height: '100%',
              width: '100%',
              flexDirection: 'column',
              alignItems: 'center',
              backgroundColor: '#073B3A',
          }
        : null;

/** Columna interior con ancho de teléfono; `null` en nativo. */
export const webContentStyle =
    Platform.OS === 'web'
        ? {
              flex: 1,
              width: '100%',
              maxWidth: WEB_MAX_WIDTH,
              backgroundColor: '#FFFFFF',
          }
        : null;

/** Relleno inferior que respeta el home indicator en web; `0` en nativo. */
export const safeAreaBottom = Platform.OS === 'web' ? 'env(safe-area-inset-bottom)' : 0;

/**
 * Añade `viewport-fit=cover` al viewport para que `env(safe-area-inset-*)`
 * funcione en iOS. Es no-op fuera de web o sin DOM.
 */
export function ensureViewportFit() {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
        return;
    }

    const content = 'width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover';
    const meta = document.querySelector('meta[name="viewport"]');

    if (meta) {
        meta.setAttribute('content', content);
    } else {
        const created = document.createElement('meta');
        created.setAttribute('name', 'viewport');
        created.setAttribute('content', content);
        document.head.appendChild(created);
    }
}
