/**
 * Documento: ajustes de presentación web de la app móvil.
 * Centra la app en un ancho de teléfono en escritorio y habilita las safe areas
 * con CSS env(). En nativo los valores son `null` y no cambia nada.
 */
import { Platform } from 'react-native';
import { light } from '@agrodoc/tokens';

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
              backgroundColor: light.colors.special,
          }
        : null;

/** Columna interior con ancho de teléfono; `null` en nativo. */
export const webContentStyle =
    Platform.OS === 'web'
        ? {
              flex: 1,
              width: '100%',
              maxWidth: WEB_MAX_WIDTH,
              backgroundColor: light.colors.surface,
          }
        : null;

/** Relleno inferior que respeta el home indicator en web; `0` en nativo. */
export const safeAreaBottom = Platform.OS === 'web' ? 'env(safe-area-inset-bottom)' : 0;

/**
 * Relleno superior que respeta el notch en web; `0` en nativo.
 * En nativo Expo deja el contenido bajo la status bar, así que no hace falta.
 */
export const safeAreaTop = Platform.OS === 'web' ? 'env(safe-area-inset-top)' : 0;

/**
 * En web, los `Modal` de react-native-web se montan en un portal hijo de
 * `<body>`, fuera del contenedor de ancho de teléfono. Este estilo centra ese
 * portal con el mismo ancho para que los modales no ocupen todo el escritorio.
 * El `transform` es necesario para que los `position: fixed` internos tomen el
 * portal como referencia.
 * shortcut: usa `:has()`, disponible en navegadores modernos; sin soporte el
 * modal vuelve a ocupar todo el ancho, no se rompe.
 */
const MODAL_FRAME_CSS = `body > div:has([aria-modal="true"]) {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 50%;
    width: 100%;
    max-width: ${WEB_MAX_WIDTH}px;
    transform: translateX(-50%);
}`;

/**
 * Inyecta una sola vez el ancho de teléfono en los portales de los modales.
 * No-op fuera de web o sin DOM.
 */
export function ensureModalFrame() {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
        return;
    }

    if (document.getElementById('agrodoc-modal-frame')) {
        return;
    }

    const style = document.createElement('style');
    style.id = 'agrodoc-modal-frame';
    style.textContent = MODAL_FRAME_CSS;
    document.head.appendChild(style);
}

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
