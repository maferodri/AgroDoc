/**
 * Documento: rutas centralizadas de la app web.
 * Define las rutas públicas y el lobby inicial que corresponde a cada rol.
 */

export const ROUTES = {
    landing: '/',
    login: '/login',
    register: '/register',
    recoverPassword: '/recover-password',
    playground: '/playground',
    farmerLobby: '/agricultor',
    farmerCrops: '/agricultor/cultivos',
    farmerCropsNew: '/agricultor/cultivos/nuevo',
    farmerCropDetail: '/agricultor/cultivos/:cropId',
    farmerCropEdit: '/agricultor/cultivos/:cropId/editar',
    farmerCropHistory: '/agricultor/cultivos/:cropId/historial',
    farmerHistory: '/agricultor/historial',
    farmerProfile: '/agricultor/perfil',
    agronomistLobby: '/agronomo',
    agronomistInbox: '/agronomo/bandeja',
    agronomistHistory: '/agronomo/historial',
    agronomistProfile: '/agronomo/perfil',
    adminLobby: '/admin',
    adminDashboard: '/admin/dashboard',
    adminUsers: '/admin/users',
    adminSubscriptions: '/admin/subscriptions',
};

/** Lobby inicial según el rol devuelto por el backend. */
export const ROLE_HOME = {
    farmer: ROUTES.farmerLobby,
    agronomist: ROUTES.agronomistLobby,
    admin: ROUTES.adminLobby,
};

/**
 * Devuelve la ruta inicial del rol; si no se reconoce, vuelve al login.
 *
 * @param {string|null} role Rol del usuario autenticado.
 * @returns {string} Ruta del lobby o del login.
 */
export function getHomeRoute(role) {
    return ROLE_HOME[role] ?? ROUTES.login;
}
