/**
 * Documento: layout del portal del agricultor (web).
 * Barra lateral fija y encabezado con regreso, notificaciones y avatar.
 * Cada página del portal entrega su contenido como `children`. Al cambiar de
 * ruta el contenido vuelve arriba y entra con una subida suave.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth, useLogout } from '@agrodoc/features';
import { ConfirmDialog, useTheme } from '@agrodoc/ui';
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
 * @param {boolean} [scroll] Si el layout envuelve el contenido en un scroll.
 */
export function FarmerLayout({
    children,
    onBack,
    activeKey = 'crops',
    scroll = true,
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const { user } = useAuth();
    const logout = useLogout();
    const [logoutOpen, setLogoutOpen] = useState(false);
    const scrollRef = useRef(null);

    // Cada cambio de página (incluido el detalle dentro de una misma vista)
    // vuelve el scroll arriba; la entrada la reproduce la `key` del contenido.
    useEffect(() => {
        scrollRef.current?.scrollTo({ y: 0, animated: false });
    }, [pathname]);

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

                        if (key === 'crops') {
                            navigate(ROUTES.farmerCrops);
                        }

                        if (key === 'history') {
                            navigate(ROUTES.farmerHistory);
                        }
                    }}
                    onLogout={() => setLogoutOpen(true)}
                />
            </View>

            <View style={styles.main}>
                <TopBar
                    userName={user?.full_name}
                    onBack={onBack}
                    onProfile={() => navigate(ROUTES.farmerProfile)}
                />

                {scroll ? (
                    <ScrollView
                        ref={scrollRef}
                        style={styles.scroll}
                        contentContainerStyle={styles.content}
                    >
                        <View
                            key={pathname}
                            testID="page-transition"
                            dataSet={{ pageEnter: true }}
                            style={styles.transition}
                        >
                            {children}
                        </View>
                    </ScrollView>
                ) : (
                    <View style={styles.fill}>{children}</View>
                )}
            </View>

            {/* Confirma el cierre de sesión antes de revocar la sesión. */}
            <ConfirmDialog
                visible={logoutOpen}
                title="Cerrar sesión"
                message="¿Seguro que quieres salir de tu cuenta?"
                confirmLabel="Cerrar sesión"
                destructive
                loading={logout.isPending}
                onConfirm={() =>
                    logout.mutate(undefined, {
                        onSettled: () => setLogoutOpen(false),
                    })
                }
                onCancel={() => setLogoutOpen(false)}
            />
        </View>
    );
}
