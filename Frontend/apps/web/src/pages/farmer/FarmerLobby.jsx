/**
 * Documento: lobby del agricultor (web).
 * La web es de consulta: el diagnóstico por cámara vive solo en la app móvil.
 * Incluye la barra lateral con inicio y cultivos habilitados, el cierre de
 * sesión disponible y el saludo del inicio.
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import { useNavigate } from 'react-router-dom';
import { useAuth, useLogout } from '@agrodoc/features';
import { GreetingTitle, Text, useTheme } from '@agrodoc/ui';
import { SidebarNav } from '../../components/SidebarNav';
import { TopBar } from '../../components/TopBar';
import { ROUTES } from '../../router/routes';

/** Secciones y acciones que todavía no tienen pantalla en la web. */
const DISABLED_KEYS = ['queries', 'payments', 'settings', 'premium'];

export default function FarmerLobby() {
    const theme = useTheme();
    const navigate = useNavigate();
    const { user } = useAuth();
    const logout = useLogout();
    const styles = useMemo(
        () => ({
            screen: {
                flex: 1,
                flexDirection: 'row',
                minHeight: '100vh',
                backgroundColor: theme.colors.background,
            },
            sidebar: {
                width: 320,
                borderRightWidth: 1,
                borderRightColor: theme.colors.border,
            },
            main: {
                flex: 1,
            },
            content: {
                flex: 1,
                alignItems: 'center',
                justifyContent: 'flex-start',
                gap: theme.spacing.sm,
                padding: theme.spacing.lg,
            },
        }),
        [theme]
    );

    return (
        <View style={styles.screen}>
            <View style={styles.sidebar}>
                <SidebarNav
                    activeKey="home"
                    disabledKeys={DISABLED_KEYS}
                    onSelect={(key) => {
                        if (key === 'crops') {
                            navigate(ROUTES.farmerCrops);
                        }

                        if (key === 'history') {
                            navigate(ROUTES.farmerHistory);
                        }
                    }}
                    onLogout={() => logout.mutate()}
                />
            </View>

            <View style={styles.main}>
                <TopBar
                    userName={user?.full_name}
                    onBack={() => navigate(-1)}
                />

                <View style={styles.content}>
                    <GreetingTitle
                        greeting="Buenos Días"
                        name={user?.full_name ?? 'Agricultor'}
                    />
                    <Text variant="body" color="notselected" align="center">
                        Para tomar fotos y diagnosticar tus cultivos usa la app
                        móvil de AgroDoc.
                    </Text>
                </View>
            </View>
        </View>
    );
}
