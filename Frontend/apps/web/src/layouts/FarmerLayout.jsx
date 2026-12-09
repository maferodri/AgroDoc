/**
 * Documento: layout del portal del agricultor (web).
 * Barra lateral fija y encabezado con regreso, notificaciones y avatar.
 * Cada página del portal entrega su contenido como `children`.
 */
import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { useNavigate } from 'react-router-dom';
import { useAuth, useLogout } from '@agrodoc/features';
import { useTheme } from '@agrodoc/ui';
import { SidebarNav } from '../components/SidebarNav';
import { TopBar } from '../components/TopBar';
import { ROUTES } from '../router/routes';
import { getStyles } from './FarmerLayout.styles';

/** Secciones del portal que aún no tienen pantalla. */
const DISABLED_KEYS = ['queries', 'payments', 'settings', 'premium'];

/**
 * @param {React.ReactNode} children Contenido de la página.
 * @param {() => void} onBack Acción del botón de regreso.
 * @param {string} [activeKey] Sección activa de la barra lateral.
 */
export function FarmerLayout({ children, onBack, activeKey = 'crops' }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const navigate = useNavigate();
    const { user } = useAuth();
    const logout = useLogout();

    return (
        <View style={styles.screen}>
            <View style={styles.sidebar}>
                <SidebarNav
                    variant="farmer"
                    activeKey={activeKey}
                    disabledKeys={DISABLED_KEYS}
                    onSelect={(key) => {
                        if (key === 'home') {
                            navigate(ROUTES.farmerLobby);
                        }

                        if (key === 'history') {
                            navigate(ROUTES.farmerHistory);
                        }
                    }}
                    onLogout={() => logout.mutate()}
                />
            </View>

            <View style={styles.main}>
                <TopBar userName={user?.full_name} onBack={onBack} />

                <ScrollView
                    style={styles.scroll}
                    contentContainerStyle={styles.content}
                >
                    {children}
                </ScrollView>
            </View>
        </View>
    );
}
