/**
 * Documento: inicio del agricultor (móvil).
 * Home con saludo y acceso rápido al diagnóstico, la cámara desde la acción
 * central y el perfil desde la barra superior. Las vistas se cambian con un
 * estado; en web cada cambio empuja historial para que "atrás" funcione.
 */
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '@agrodoc/features';
import { Button, GreetingTitle, Icon, Text, useTheme } from '@agrodoc/ui';
import { BottomNav } from '../../components/BottomNav';
import { FadeView } from '../../components/FadeView/FadeView';
import { TopBar } from '../../components/TopBar';
import { useHistoryView } from '../../config/useHistoryView';
import CameraScreen from './CameraScreen';
import CropsScreen from './CropsScreen';
import DiagnosisResultScreen from './DiagnosisResultScreen';
import PhotoVerificationScreen from './PhotoVerificationScreen';
import ProfileScreen from './ProfileScreen';
import { getStyles } from './FarmerLobbyScreen.styles';

export default function FarmerLobbyScreen() {
    const theme = useTheme();
    const styles = getStyles(theme);
    const { user } = useAuth();
    const [view, setView] = useState('home');
    const [photo, setPhoto] = useState(null);
    const [prediction, setPrediction] = useState(null);

    // Navegación con historial (web) sobre el estado local.
    const navigate = useHistoryView(view, setView);
    const goHome = useCallback(() => navigate('home'), [navigate]);

    if (view === 'camera') {
        return (
            <CameraScreen
                onBack={goHome}
                onCapture={(captured) => {
                    setPhoto(captured);
                    navigate('verify');
                }}
            />
        );
    }

    if (view === 'verify' && photo) {
        return (
            <PhotoVerificationScreen
                photo={photo}
                onBack={goHome}
                onRetake={() => navigate('camera')}
                onReplace={(picked) => setPhoto(picked)}
                onAnalyzed={(result) => {
                    setPrediction(result);
                    navigate('result');
                }}
            />
        );
    }

    if (view === 'result' && photo && prediction) {
        return (
            <DiagnosisResultScreen
                photo={photo}
                prediction={prediction}
                onBack={goHome}
                onCapture={() => navigate('camera')}
            />
        );
    }

    if (view === 'profile') {
        return <ProfileScreen onBack={goHome} />;
    }

    if (view === 'crops') {
        return (
            <CropsScreen
                onBack={goHome}
                onCapture={() => navigate('camera')}
                onNavigate={(key) => {
                    if (key === 'home') {
                        goHome();
                    }

                    if (key === 'settings') {
                        navigate('profile');
                    }
                }}
            />
        );
    }

    return (
        <View style={styles.screen}>
            <TopBar
                title="Inicio"
                leftAction={{
                    icon: 'person',
                    label: 'Perfil',
                    onPress: () => navigate('profile'),
                }}
                rightActions={[
                    {
                        icon: 'bell',
                        label: 'Notificaciones',
                        disabled: true,
                    },
                ]}
            />

            <FadeView style={styles.content}>
                <GreetingTitle
                    greeting="Buenos Días"
                    name={user?.full_name ?? 'Agricultor'}
                />

                {/* Tarjeta principal: arranca el flujo de diagnóstico. */}
                <View style={styles.card}>
                    <View style={styles.cardIcon}>
                        <Icon
                            name="leaf"
                            size={theme.typography.fontSize.xl}
                            color={theme.colors.textOnPrimary}
                        />
                    </View>
                    <Text variant="subtitle" color="primary">
                        Revisa tu cultivo
                    </Text>
                    <Text variant="caption" color="notselected">
                        Toma o sube una foto de la hoja y conoce la plaga en
                        segundos.
                    </Text>
                    <Button
                        title="Diagnosticar ahora"
                        fullWidth
                        onPress={() => navigate('camera')}
                    />
                </View>
            </FadeView>

            <BottomNav
                activeKey="home"
                onCapture={() => navigate('camera')}
                onSelect={(key) => {
                    if (key === 'crops') {
                        navigate('crops');
                    }

                    if (key === 'settings') {
                        navigate('profile');
                    }
                }}
            />
        </View>
    );
}
