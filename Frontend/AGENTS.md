# AGENTS.md — Frontend AgroDoc

Guía operativa para agentes. Leer antes de tocar `Frontend/`.
Al terminar una tarea, actualizar este archivo (ver **Mantenimiento de este archivo**).
Contexto amplio: `../docs/AgroDoc_Frontend_Estructura.md`.
Si trabajas en `apps/mobile`, lee también `apps/mobile/AGENTS.md` (reglas de Expo).

## Contexto obligatorio con graphify

**Toda tarea empieza consultando el grafo de conocimiento**, no leyendo el código a ciegas.
El grafo vive en `graphify-out/` y sus reglas en `.agents/rules/graphify.md`
(`trigger: always_on`); el flujo está en `.agents/workflows/graphify.md`.

Antes de explorar o modificar archivos:

1. `graphify query "<pregunta>"` para ubicar código y arquitectura (o `query_graph` por MCP).
2. `graphify path "<A>" "<B>"` para relaciones y `graphify explain "<concepto>"` para un nodo.
3. Si existe `graphify-out/wiki/index.md`, navegar la wiki antes que leer archivos crudos.
4. Usar `graphify-out/GRAPH_REPORT.md` solo para revisión de arquitectura amplia o cuando
   query/path/explain no alcancen.

Si `graphify-out/graph.json` no existe, generarlo con `graphify .` antes de continuar.
Tras modificar código, ejecutar `graphify update .` (solo AST, sin costo de API) para mantener
el grafo al día. El grafo es la fuente de contexto; este archivo solo resume reglas y estado.

## Reglas no negociables

- **JavaScript** (`.js` / `.jsx`). No TypeScript, no archivos `.ts` / `.tsx`.
- **Componentes UI puros**: sin llamadas a API ni acceso a stores. Todo entra por props.
- **Componentes exclusivos de una plataforma**: si un componente solo se renderiza en web o solo en móvil, vive en `apps/web/src/components/` o `apps/mobile/src/components/`. `packages/ui` es solo para lo compartido entre ambas apps. El usuario avisa cuando un componente nuevo es exclusivo; si no lo indica, se asume compartido.
- **Comentarios en español**: todo documento/archivo, clase, función, método o bloque complejo debe explicar con comentarios qué hace y con qué finalidad.
- **Estilos solo con tokens**: `useTheme()` + `StyleSheet`. Nada de colores/espaciados fijos.
- Usar **tokens semánticos** (`colors.primary`), nunca primitivos (`color.green.500`).
- **No editar** `packages/tokens/build/` (es generado).
- Las apps importan solo la API pública: `@agrodoc/ui`, `@agrodoc/tokens`.
- Cada componente en su carpeta: `Componente.jsx`, `Componente.styles.js`, `index.js`.
- Variantes por props (`variant`, `size`, `status`), no duplicar componentes.
- Código específico de plataforma: `Componente.web.jsx` / `Componente.native.jsx`.
- **Playground como catálogo**: todo componente visual de `packages/ui` debe agregarse a `apps/web/src/pages/Playground.jsx` bajo su categoría (`Átomo`, `Molécula`, `Organismo`, `Feedback`). Los componentes exclusivos del móvil no se cargan en la web.
- **Estilo de código — skill `ponytail` (obligatoria)**: cargar la skill `ponytail` antes de escribir o modificar cualquier código. Actuar como dev senior perezoso; el cambio más pequeño que resuelve la tarea completa (incluyendo callers y tests), sin abstracciones, opciones ni features no pedidas. Cerrar cada respuesta con lo omitido y el riesgo relevante.

## Estructura

```
Frontend/
├─ apps/
│  ├─ web/        React + Vite · Playground en /playground (solo DEV)
│  │              components/ = componentes exclusivos de web
│  └─ mobile/     Expo + React Native
│                 components/ = componentes exclusivos de móvil
├─ packages/
│  ├─ tokens/     Style Dictionary → build/light.js
│  ├─ ui/         átomos/moléculas/organismos + tema + Storybook
│  ├─ features/   lógica por épica (auth, diagnóstico, suscripciones, admin)
│  ├─ api/        cliente HTTP + handlers MSW compartidos
│  ├─ utils/      utilidades puras (confianza)
│  └─ store/      scaffold de estado global
├─ turbo.json
└─ pnpm-workspace.yaml
```

## Pruebas

| Capa | Herramienta | Ubicación |
|---|---|---|
| Unitarias | Vitest | `packages/utils`, `packages/features/*/schemas`, `apps/web` |
| Componentes web | Vitest + RTL | `packages/ui`, `apps/web` |
| Componentes móvil | Jest + jest-expo + RNTL | `apps/mobile` |
| API simulada | MSW | `packages/api/src/mocks` (`@agrodoc/api/mocks`) |
| E2E web | Playwright | `apps/web/e2e` |
| E2E móvil | Maestro | `apps/mobile/.maestro` |
| Visual | Storybook | `packages/ui/.storybook` + `*.stories.jsx` |

- Los handlers MSW cubren login por rol, registro, diagnóstico alto/medio/bajo, consultas, pagos, suscripción, cultivos y administración.
- Playwright intercepta `**/api/v1/**` con `apps/web/e2e/fixtures.js`; no requiere backend.
- En Vitest, `react-native` se aliasa a `react-native-web` y `react-native-svg` a su build web.
- Si una prueba de UI falla por versiones de React, revisar que `react` y `react-dom` estén fijados a `19.3.0` en ui/features/web (misma versión que Expo).

## Flujo tokens → UI → app

```
src/primitives/*.json + src/semantic/light.json
  └─ pnpm --filter @agrodoc/tokens build
       └─ build/light.js  (objeto plano y numérico)
            └─ @agrodoc/tokens exporta { light }
                 └─ <ThemeProvider theme={light}> en la app
                      └─ useTheme() en componentes de @agrodoc/ui
```

- `packages/ui` **no importa tokens**: recibe el tema por contexto.
- Web: Vite aliasa `react-native` → `react-native-web` (`apps/web/vite.config.js`).
- Móvil: Metro resuelve `react-native` nativo. Sin alias.
- Mismo `Button.jsx` sirve para ambas plataformas.

## Comandos

```bash
cd Frontend
pnpm install

# Web (dev)
pnpm --filter @agrodoc/web dev

# Pruebas automatizadas
pnpm lint                     # ESLint raíz (apps + paquetes + pruebas)
pnpm test                     # Vitest/Jest vía Turborepo
pnpm --filter web test:e2e    # Playwright (levanta Vite)
pnpm --filter mobile test     # Jest + jest-expo
pnpm --filter ui storybook    # catálogo visual en :6006
maestro test apps/mobile/.maestro

# Tokens (OBLIGATORIO tras editar JSON de tokens)
pnpm --filter @agrodoc/tokens build

# Build producción web
pnpm --filter @agrodoc/web build

# Móvil (Expo)
pnpm --filter @agrodoc/mobile start
```

- Para dependencias de Expo usar `npx expo install` dentro de `apps/mobile`.
- Para ver el portal del agrónomo con datos reales: `./scripts/backend.sh` (desde la raíz del repo) siembra casos en todos los estados. Entrar con `agronomo@demo.com` / `Demo1234`.
- En Expo Go no hace falta configurar la URL: se deriva la IP de Metro y el puerto 8000. Para otra red, túnel o producción, define `EXPO_PUBLIC_API_URL` (ver `apps/mobile/.env.example`).
- Tras agregar dependencias workspace, ejecutar `pnpm install`.
- No existe `pnpm build` en la raíz; usar filtros o `pnpm turbo build`.
- `pnpm test` solo ejecuta paquetes con script `test`; la tarea está en `turbo.json` y usa caché.

## Dónde tocar según la tarea

| Tarea | Ruta |
|---|---|
| Nuevo token | `packages/tokens/src/{primitives,semantic}/` + build |
| Nuevo átomo | `packages/ui/src/atoms/X/` + exportar en `packages/ui/index.js` |
| Componente exclusivo web | `apps/web/src/components/<Nombre>/` |
| Componente exclusivo móvil | `apps/mobile/src/components/<Nombre>/` |
| Probar visualmente | `apps/web/src/pages/Playground.jsx` (catálogo por niveles) |
| Nueva página web | `apps/web/src/pages/<área>/` + ruta en `apps/web/src/router/AppRouter.jsx` |
| Nueva pantalla móvil | `apps/mobile/src/screens/<área>/` |
| Lógica de una épica | `packages/features/<épica>/` (hooks, esquemas, servicios) |

## Estado actual

| Área | Estado | Nota |
|---|---|---|
| Tokens | ✅ | build exporta valores planos y números; familia display `Schibsted Grotesk` |
| Tema | ✅ | `ThemeProvider` + `useTheme` |
| UI atoms | 🟡 | `Button`, `Input`, `DigitInput`, `Icon`, `Avatar`, `Text`, `Checkbox`, `DynamicBar`, `Divider`, `Badge`, `ListNavButton`, `OptionsButton`; falta `Switch` |
| UI assets | ✅ | logotipo (`AGRODOC_LOGO`) y fondos de auth (`LOGIN_BACKGROUND`, `REGISTER_BACKGROUND`) |
| UI moléculas | ✅ | `FormField`, `SelectField`, `PasswordInput`, `CheckboxInput`, `StepIndicator`, `OrDivider`, `ConfidenceBar`, `PestName`, `ConfidenceScore`, `NavItem` (clic animado en web), `Callout`, `CodeInput`, `ListNavigator` |
| UI organismos | 🟡 | `LoginForm`, `RegisterForm`, `PasswordResetForm`, `PasswordResetConfirmForm`, `Alert`, `ConfirmDialog`, `GreetingTitle`, `CropCard`; faltan header compartido y navegación |
| Playground web | ✅ | catálogo por niveles con Badge, ListNavButton, OptionsButton, ConfidenceBar, Alert, ConfirmDialog, SelectField, CropSavedDialog (web), CropLocationMap (web), NavItem, ListNavigator, GreetingTitle, SidebarNav (web), TopBar (web), UsersList (web), UserActionsMenu (web), ChangeRoleDialog (web), ConsultationInbox (web), ConsultationDetail (web), ConsultationsHistory (web), FarmerConsultation (web), AgronomistProfile (web), Callout, CodeInput, CropCard y formularios de recuperación |
| App web | ✅ | landing pública en `/` (secciones de una pantalla, fotos del brochure, ventana con la UI real y CTA a login) más login, registro, recuperación de contraseña, guard por rol, barra lateral por portal (agricultor/admin), panel admin con tabla de usuarios paginada, menú de acciones (cambio de rol y activar/desactivar), portal del agrónomo (`/agronomo`: barra lateral con Consultas e Historial, bandeja con orden oldest/urgencia, detalle con tratamientos del diagnóstico, conversación, respuesta y resolución, historial paginado y perfil con especialidad/licencia/disponibilidad accesible desde el avatar de la topbar), home del agricultor con saludo, accesos fotográficos a cultivos e historial, resumen de diagnósticos recientes, consejo del día y cierre de sesión con confirmación, perfil de solo lectura en `/agricultor/perfil` (desde el avatar de la topbar, con cierre de sesión confirmado), «Mis Cultivos» en `/agricultor/cultivos` (lista, alta en `/nuevo` con mapa Leaflet para ubicar el lote, detalle por id y edición en `/editar`, ambos con el mapa de ubicación opaco de solo lectura) e historial de diagnósticos de solo seguimiento en `/agricultor/historial` (lista + detalle con foto, sin cámara) más el historial filtrado por cultivo en `/agricultor/cultivos/:id/historial` (misma vista con el nombre del cultivo y su detalle), y seguimiento de la consulta en ese detalle (estado, conversación y respuesta al agrónomo); el contenido de cada página vuelve al inicio del scroll y entra con una subida suave al cambiar de ruta, y el navbar responde al clic con una animación |
| App móvil | ✅ | login, registro, recuperación de contraseña, bloqueo admin con logotipo, saludo y acceso web, inicio del agricultor con saludo, barra superior (`src/components/TopBar`), barra inferior (`src/components/BottomNav`, con Inicio/Cultivos/Historial/Ajustes y cámara central), cámara real (`src/screens/farmer/CameraScreen`), verificación de la foto (`src/components/PhotoVerification`) con validación de peso/formato, detección con `/detection/predict` y modal de progreso (`src/components/AnalysisModal`), resultado que pide el cultivo tras detectar y guarda con `POST /diagnoses` (`DiagnosisResultScreen` + `DiagnosisDetail`), envío manual al agrónomo para confianza alta (`src/components/SendToAgronomist`) y automático para confianza baja, historial por cultivo (`DiagnosisHistoryScreen`) que muestra el estado de la consulta cuando el diagnóstico se escaló, con detalle (`DiagnosisDetailScreen`, foto, tratamientos y seguimiento de la consulta), «Mis Cultivos» (`src/screens/farmer/CropsScreen`) con alta (`CropFormScreen`, mapa `CropLocationMap` con toque y GPS), detalle (`CropDetailScreen`) y edición (`CropEditScreen`) con el mapa opaco de solo lectura; portal del agrónomo (`AgronomistNavigator`: barra inferior Consultas/Historial, topbar con título y contexto (nombre/rol), acceso al perfil y cierre de sesión, bandeja, detalle con respuesta y botón de envío fijo, y perfil editable con especialidad/licencia/disponibilidad); la entrada de cada vista la administra `FadeView` desde los navegadores; backend por IP de Metro o `EXPO_PUBLIC_API_URL` |
| Feature auth | ✅ | esquemas, servicios, hooks (401/409), store, `RoleGuard`, recuperación en dos pasos y `LogoutButton` |
| Feature diagnóstico | ✅ | servicio persistido `POST /diagnoses`, historial `GET /diagnoses` (filtro por cultivo) y detalle `GET /diagnoses/{id}`, validación de peso y formato de la foto, confianza alta/media/baja y consulta con agrónomo; se conservan los servicios heredados `/diagnosis` y `/detection/predict` para mocks |
| Feature cultivos | ✅ | lista desde `GET /crops` (`useCrops`), alta con `POST /crops` (`useCreateCrop`, con etapa de crecimiento opcional y fecha de siembra no futura), edición con `PATCH /crops/{id}` (`useUpdateCrop`; la UI edita tipo y etapa, el contrato también admite `status`), borrado lógico con `DELETE /crops/{id}` (`useDeleteCrop`), catálogo autenticado `GET /crop-types` (`useCropTypes`), esquema del contrato real, subtítulo derivado de `growth_stage`/`status`, formato de fecha/coordenadas y fecha `MM/DD/YYYY` autoformateada con barras inmediatas; lote, fecha y ubicación son solo lectura en la edición; la web reutiliza hooks, esquema y utilidades y ubica el lote con mapa o GPS |
| Feature suscripciones | ✅ | plan básico sin muro de pago y registro de pagos |
| Feature admin | ✅ | lista de usuarios, cambio de estado y de rol (incluye asignar `agronomist`) |
| Feature consultations | ✅ | bandeja/historial paginado (`sort`/`limit`/`offset`), detalle con `ConsultationDetail`, conversación, resolución (exige respuesta del agrónomo), estado de la consulta unificado en el historial de diagnósticos del agricultor, `CONSULTATION_STATUS`, `pests` y `crops` |
| Feature agronomists | ✅ | perfil propio vía `GET /agronomists/me` y edición con `PATCH /agronomists/me` (`specialty`, `license_number`, `is_available`) |
| api / store / utils | 🟡 | `@agrodoc/api` con cliente y MSW; `utils` con confianza y validación de fotos; `store` sigue como scaffold |
| Pruebas | ✅ | `pnpm lint`, `pnpm test`, Playwright y Storybook funcionan |

## Mantenimiento de este archivo

Todo agente debe actualizarlo al terminar una tarea que cambie el proyecto:

1. **Estado actual**: actualizar solo si cambió el estado real de un área (✅ / 🟡 / ⏳).
2. **Pendientes**: quitar lo completado y agregar lo nuevo.
3. **Reglas / estructura / comandos / trampas**: modificar solo si el cambio afecta cómo se trabaja.
4. **Playground**: si creaste o modificaste un componente de `packages/ui` o uno exclusivo de la web, actualízalo en `apps/web/src/pages/Playground.jsx` bajo su categoría.
5. **Grafo**: ejecutar `graphify update .` para reflejar los cambios de código.

Reglas de escritura:

- Sin bitácora ni historial de cambios: este archivo describe el presente, no el pasado.
- No incluir crónicas, diffs, código ni historial de conversaciones.
- Si el archivo supera ~150 líneas, consolidar secciones en vez de seguir agregando.
- Si el código y este archivo difieren, **corregir este archivo** antes de finalizar.

## Pendientes

- Añadir `og:image` y dominio canónico a la landing.
- Persistir la sesión móvil con almacenamiento seguro (hoy queda en memoria).
- Crear átomo `Switch`, organismos pendientes (header compartido) y moléculas restantes de navegación.
- Backend: `crops` no guarda área/superficie; el form móvil no la muestra porque `POST /crops` la rechaza.
- Backend: validar que `planted_on` no sea futura; hoy solo la web y el móvil lo bloquean.
- Móvil: habilitar «Recomendaciones» del detalle de cultivo; el botón sigue deshabilitado.
- Añadir script `watch` de tokens para desarrollo.
- Eliminar `apps/web/src/App.css` (resto del template Vite, ya sin uso).
- Ejecutar el flujo Maestro contra un backend/emulador real en CI.
- Pendiente backend: total de paginación del historial (p. ej. `X-Total-Count`).

## Trampas conocidas

- **Botones sin estilos** → `build/light.js` desactualizado o tokens exportados como objetos. Ejecutar build de tokens.
- **Subida de archivos en Expo 58** → el `fetch` global es `expo/fetch`, que solo acepta `Blob`/`File` en `FormData` (una parte `{ uri }` de React Native lanza «Unsupported FormDataPart implementation» o llega como texto). En móvil usar `new File(uri)` de `expo-file-system`; en web ese módulo no existe (`validatePath is not a function`), así que hay que convertir el data URL de la cámara con `fetch(uri).blob()`.
- `useTheme()` lanza error si el componente no está dentro de `<ThemeProvider>`.
- No importar rutas internas (`@agrodoc/ui/src/...`); usar `@agrodoc/ui`.
- No usar `react-native-web` directamente en componentes compartidos.
- **Sesión web por pestaña** → `packages/features/auth/store/tokenStorage.js` usa `sessionStorage` (clave `agrodoc.auth.session`) para que dos perfiles en el mismo navegador no se pisen; recargar conserva la sesión de esa pestaña, pero abrir otra pestaña o cerrar el navegador exige iniciar sesión. Al arrancar se borra la clave antigua de `localStorage`. Los fixtures de Playwright (`apps/web/e2e/fixtures.js`) siembran esa clave en `sessionStorage`, no en `localStorage`.
- Los iconos se referencian por `name`; usar `ICON_NAMES` para validar nombres disponibles y no importar SVG sueltos.
- El átomo `Text` choca con el `Text` de `react-native`; importarlo como alias (p. ej. `Text as UIText`).
- **URL de API `undefined` en el navegador** → Vite solo inyecta variables `VITE_*` vía `import.meta.env`; `process.env` no existe en el bundle. La web fija la URL en `main.jsx`; el paquete `@agrodoc/api` mantiene un valor por defecto literal para móvil y tests.
- **API móvil inalcanzable en Expo Go** → `apps/mobile/src/config/api.js` resuelve la URL al arrancar: `EXPO_PUBLIC_API_URL`, luego la IP de Metro con puerto 8000 y, por último, `localhost`. En producción la variable es obligatoria; en modo túnel (`*.exp.direct`) también, porque el túnel no expone el backend.
- **Iconos no cargan en dev o falla `TurboModuleRegistry`** → el optimizer de Vite 8 no hereda `resolve.alias` ni `resolve.extensions`; revisar `optimizeDeps.rolldownOptions` en `apps/web/vite.config.js` (los alias deben repetirse ahí en formato objeto).
- El Playground no existe en producción (`import.meta.env.DEV`).
- `pnpm --filter @agrodoc/web build` falla con Vite 8.3.2/Rolldown al resolver el shim `react-native-svg-sound` como ruta relativa (`../../UNLOADABLE_DEPENDENCY`); el modo dev y los tests no se ven afectados.
- `packages/ui/src/theme/tokens.js` existe pero **no** está exportado en `index.js`; no asumir que está disponible.
- `Text` resuelve su `fontFamily` con `fontFamily.web.js`; en web agrega fallback sans porque Inter no se carga por defecto.
- Los hooks de `@agrodoc/features` (React Query) fallan sin `QueryClientProvider`; la app debe montarlo antes del router.
- **Tipografías web desde Google Fonts** → `apps/web/src/index.css` importa Inter y Schibsted Grotesk (token `typography.fontFamily.display`); sin red se usa el fallback del sistema.
- **Catálogo de cultivos vacío** → `GET /crop-types` devuelve `[]` si `crop_types` no tiene filas **o** si sus `code` no son `coffee`/`maize`/`bean` (el backend filtra por `SUPPORTED_CROP_TYPE_CODES`). El seed está en `scripts/seed_agronomo.sql` y lo aplica `./scripts/backend.sh` (no `dev.sh` ni `--no-seed`). Si la tabla ya tiene filas con otro `code`, corregir el `code` de esa misma fila (no insertar duplicados) para no romper los `crops.crop_type_id` existentes.
- **Edición de cultivo** → `PATCH /crops/{id}` solo acepta `crop_type_id`, `status` y `growth_stage`; lote, fecha de siembra y ubicación son inmutables. Enviar `name`, `planted_on` o coordenadas responde 422.
- **Modal invisible al montarse con `visible`** → en React 19 + `react-native-web`, un `Modal` montado condicionalmente con `visible` es removido del portal por el doble efecto de `StrictMode` y queda fuera del DOM. Dejar el `Modal` siempre montado y controlar solo `visible` (como `ConfirmDialog`).
- **Ubicación web** → `navigator.geolocation` solo funciona en `localhost` o HTTPS; en una IP de LAN por HTTP el navegador lo bloquea. `apps/web/src/config/location.js` muestra el motivo en pantalla, `apps/mobile/src/config/location.web.js` hace lo mismo y `src/config/location.js` usa expo-location en nativo.
- **Mapa de ubicación web** → `CropLocationMap` usa Leaflet + tiles de OpenStreetMap (sin API key). Los tiles necesitan red, pero el punto y las coordenadas se guardan igual si fallan; el marcador es un `circleMarker` para no depender de las imágenes por defecto de Leaflet. Con `readOnly` se atenúa (opacidad) y desactiva clics y arrastre, pero mantiene los botones de zoom; el detalle y la edición del cultivo lo usan así porque la ubicación es inmutable.
- **Mapa de ubicación móvil** → `apps/mobile/src/components/CropLocationMap` usa `react-native-maps` (incluido en Expo Go, sin clave). En build nativo de producción Android hay que registrar la clave de Google Maps en el plugin `react-native-maps` de `app.json`; los botones +/− son propios porque `zoomControlEnabled` solo existe en Android. `CropLocationMap.web.jsx` usa Leaflet + OpenStreetMap (igual que la app web) porque `react-native-maps` no soporta web, así que el build web del móvil también muestra el mapa. `scrollEnabled={false}` evita que el mapa nativo capture el desplazamiento del `ScrollView`.
- **Fotos de diagnóstico en el build web del móvil** → las imágenes se sirven en `/media/...` (fuera de `/api/v1`); `apps/mobile/nginx.conf` debe proxear también `/media/` al API o el historial mostrará imágenes rotas.
- **Código de recuperación de un solo uso** → `/auth/password-reset/verify` marca el código como verificado. Si el `confirm` falla por red, reutilizar el `reset_token` guardado; volver a verificar el mismo código responde `invalid_reset_code` y obliga a reenviar uno nuevo.
- **Tarjetas de auth más altas que el viewport** → en web, la raíz de la página debe usar `flexGrow: 1` (no `flex: 1`) y centrar la tarjeta con `marginVertical: 'auto'`; con alto fijo en `100vh` y `justifyContent: 'center'` la tarjeta se recorta por arriba y no se puede desplazar.
- **Animaciones en web con React Native** → `Animated` de `react-native-web` rompe el bundle de Vite (`ReferenceError: global is not defined`). Usar animaciones CSS vía `StyleSheet` (`animationKeyframes`, `animationDuration`, `transitionProperty`) o un componente propio; no hace falta `Animated` para transiciones simples.
- **Estado `pressed` tardío en web** → el `Pressable` de react-native-web aplica el estado presionado 50 ms después (`DEFAULT_PRESS_DELAY_MS`); en pulsaciones cortas no se alcanza a ver. Pasar `delayPressIn={0}` cuando la animación de clic deba reaccionar al instante.
- **Modales del móvil en el build web** → `react-native-web` monta cada `Modal` en un portal hijo de `<body>`, fuera del contenedor de ancho de teléfono (`webContentStyle`). `ensureModalFrame()` (`apps/mobile/src/config/webLayout.js`) inyecta CSS que limita ese portal a `WEB_MAX_WIDTH`; cualquier modal nuevo debe seguir usando `Modal` de `react-native` para quedar cubierto.

<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": false` in the root `turbo.json` or `turbo.jsonc` to opt out; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->
