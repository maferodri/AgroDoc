/**
 * Documento: navegación raíz de la app móvil.
 * Decide entre el login y el lobby del rol con la sesión del feature auth.
 */
import { useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '@agrodoc/features';
import { useTheme } from '@agrodoc/ui';
import { FadeView } from '../components/FadeView/FadeView';
import AdminNotAllowedScreen from '../screens/admin/AdminNotAllowedScreen';
import AgronomistNavigator from '../screens/agronomist/AgronomistNavigator';
import LoginScreen from '../screens/auth/LoginScreen';
import RecoverPasswordScreen from '../screens/auth/RecoverPasswordScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import FarmerLobbyScreen from '../screens/farmer/FarmerLobbyScreen';

/** Lobby que corresponde a cada rol del backend. */
const LOBBY_BY_ROLE = {
    farmer: FarmerLobbyScreen,
    agronomist: AgronomistNavigator,
};

/**
 * Pantallas públicas de autenticación.
 * Al montarse arranca en login, así que cerrar sesión siempre vuelve al login.
 */
function PublicAuth() {
    const [screen, setScreen] = useState('login');
    const theme = useTheme();

    let content;

    if (screen === 'register') {
        content = <RegisterScreen onLogin={() => setScreen('login')} />;
    } else if (screen === 'recoverPassword') {
        content = (
            <RecoverPasswordScreen onLogin={() => setScreen('login')} />
        );
    } else {
        content = (
            <LoginScreen
                onRegister={() => setScreen('register')}
                onForgotPassword={() => setScreen('recoverPassword')}
            />
        );
    }

    // La `key` remonta la transición al cambiar de pantalla pública. El fondo
    // fica fuera de la animación para que el fade no parpadee.
    return (
        <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
            <FadeView key={screen}>{content}</FadeView>
        </View>
    );
}

export default function RootNavigator() {
    const { isAuthenticated, role } = useAuth();
    const theme = useTheme();

    if (!isAuthenticated || !role) {
        return <PublicAuth />;
    }

    // El panel de administración es exclusivamente web.
    if (role === 'admin') {
        return (
            <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
                <FadeView>
                    <AdminNotAllowedScreen />
                </FadeView>
            </View>
        );
    }

    // Cada lobby monta su propia transición de entrada.
    const Lobby = LOBBY_BY_ROLE[role] ?? FarmerLobbyScreen;

    return <Lobby />;
}
