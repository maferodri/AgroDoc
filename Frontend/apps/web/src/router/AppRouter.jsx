/**
 * Documento: rutas de la app web.
 * Redirige la raíz y el login según la sesión, y registra los lobbies por rol.
 * El Playground solo existe en desarrollo.
 */
import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom';
import { useAuth } from '@agrodoc/features';
import Login from '../pages/auth/Login';
import RecoverPassword from '../pages/auth/RecoverPassword';
import Register from '../pages/auth/Register';
import DashboardPage from '../pages/admin/DashboardPage';
import SubscriptionsPage from '../pages/admin/SubscriptionsPage';
import UsersPage from '../pages/admin/UsersPage';
import AgronomistLobby from '../pages/agronomist/AgronomistLobby';
import CropsPage from '../pages/farmer/CropsPage';
import CropDetailPage from '../pages/farmer/CropDetailPage';
import CropEditPage from '../pages/farmer/CropEditPage';
import CropFormPage from '../pages/farmer/CropFormPage';
import FarmerHistoryPage from '../pages/farmer/FarmerHistoryPage';
import FarmerLobby from '../pages/farmer/FarmerLobby';
import FarmerProfilePage from '../pages/farmer/FarmerProfilePage';
import Landing from '../pages/landing/Landing';
import Playground from '../pages/Playground';
import { PanelLayout } from '../layouts/PanelLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { ROUTES, getHomeRoute } from './routes';

/**
 * Muestra la landing pública a los visitantes; si hay sesión, lleva al lobby
 * del rol para no obligar a un usuario autenticado a volver a entrar.
 */
function LandingHome() {
    const { isAuthenticated, role } = useAuth();

    if (isAuthenticated && role) {
        return <Navigate to={getHomeRoute(role)} replace />;
    }

    return <Landing />;
}

/** Evita mostrar el login cuando el usuario ya tiene sesión activa. */
function PublicLogin() {
    const { isAuthenticated, role } = useAuth();

    if (isAuthenticated && role) {
        return <Navigate to={getHomeRoute(role)} replace />;
    }

    return <Login />;
}

/** Evita mostrar el registro cuando el usuario ya tiene sesión activa. */
function PublicRegister() {
    const { isAuthenticated, role } = useAuth();

    if (isAuthenticated && role) {
        return <Navigate to={getHomeRoute(role)} replace />;
    }

    return <Register />;
}

/** Evita mostrar la recuperación cuando el usuario ya tiene sesión activa. */
function PublicRecoverPassword() {
    const { isAuthenticated, role } = useAuth();

    if (isAuthenticated && role) {
        return <Navigate to={getHomeRoute(role)} replace />;
    }

    return <RecoverPassword />;
}

export default function AppRouter() {
    return (
        <BrowserRouter>
        <Routes>
            {/* Rutas públicas */}
            <Route path={ROUTES.login} element={<PublicLogin />} />
            <Route path={ROUTES.register} element={<PublicRegister />} />
            <Route
                path={ROUTES.recoverPassword}
                element={<PublicRecoverPassword />}
            />
            <Route path="/" element={<LandingHome />} />

            {/* Lobbies por rol, protegidos contra acceso cruzado */}
            <Route
                path={ROUTES.farmerCrops}
                element={
                    <ProtectedRoute roles={['farmer']}>
                        <CropsPage />
                    </ProtectedRoute>
                }
            />
            <Route
                path={ROUTES.farmerCropsNew}
                element={
                    <ProtectedRoute roles={['farmer']}>
                        <CropFormPage />
                    </ProtectedRoute>
                }
            />
            <Route
                path={ROUTES.farmerCropDetail}
                element={
                    <ProtectedRoute roles={['farmer']}>
                        <CropDetailPage />
                    </ProtectedRoute>
                }
            />
            <Route
                path={ROUTES.farmerCropEdit}
                element={
                    <ProtectedRoute roles={['farmer']}>
                        <CropEditPage />
                    </ProtectedRoute>
                }
            />
            <Route
                path={ROUTES.farmerCropHistory}
                element={
                    <ProtectedRoute roles={['farmer']}>
                        <FarmerHistoryPage />
                    </ProtectedRoute>
                }
            />
            <Route
                path={`${ROUTES.farmerCropHistory}/:id`}
                element={
                    <ProtectedRoute roles={['farmer']}>
                        <FarmerHistoryPage />
                    </ProtectedRoute>
                }
            />
            <Route
                path={ROUTES.farmerHistory}
                element={
                    <ProtectedRoute roles={['farmer']}>
                        <FarmerHistoryPage />
                    </ProtectedRoute>
                }
            />
            <Route
                path={ROUTES.farmerProfile}
                element={
                    <ProtectedRoute roles={['farmer']}>
                        <FarmerProfilePage />
                    </ProtectedRoute>
                }
            />
            <Route
                path={`${ROUTES.farmerHistory}/:id`}
                element={
                    <ProtectedRoute roles={['farmer']}>
                        <FarmerHistoryPage />
                    </ProtectedRoute>
                }
            />
            <Route
                path={`${ROUTES.farmerLobby}/*`}
                element={
                    <ProtectedRoute roles={['farmer']}>
                        <FarmerLobby />
                    </ProtectedRoute>
                }
            />
            <Route
                path={ROUTES.agronomistLobby}
                element={
                    <ProtectedRoute roles={['agronomist']}>
                        <PanelLayout variant="agronomist" />
                    </ProtectedRoute>
                }
            >
                <Route
                    index
                    element={<Navigate to={ROUTES.agronomistInbox} replace />}
                />
                <Route path="bandeja" element={<AgronomistLobby />} />
                <Route path="bandeja/:id" element={<AgronomistLobby />} />
                <Route path="historial" element={<AgronomistLobby />} />
                <Route path="perfil" element={<AgronomistLobby />} />
                <Route
                    path="*"
                    element={<Navigate to={ROUTES.agronomistInbox} replace />}
                />
            </Route>
            <Route
                path={ROUTES.adminLobby}
                element={
                    <ProtectedRoute roles={['admin']}>
                        <PanelLayout />
                    </ProtectedRoute>
                }
            >
                <Route
                    index
                    element={<Navigate to={ROUTES.adminDashboard} replace />}
                />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="users" element={<UsersPage />} />
                <Route
                    path="subscriptions"
                    element={<SubscriptionsPage />}
                />
                <Route
                    path="*"
                    element={<Navigate to={ROUTES.adminDashboard} replace />}
                />
            </Route>

            {/* Solo en desarrollo, fuera de ProtectedRoute */}
            {import.meta.env.DEV && (
            <Route path={ROUTES.playground} element={<Playground />} />
            )}

            {/* Rutas privadas (ProtectedRoute) van después */}
        </Routes>
        </BrowserRouter>
    );
}
