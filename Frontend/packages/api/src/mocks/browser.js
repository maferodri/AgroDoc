/**
 * Documento: mocks MSW para el navegador.
 * Exporta solo handlers y datos: nunca importa `msw/node`, así Vite no arrastra
 * `node:async_hooks` al bundle web. El worker se monta con `msw/browser`.
 */
export { API_BASE_URL, DEMO_USERS, handlers, resetMockDatabase } from './handlers.js';
