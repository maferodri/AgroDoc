/**
 * Documento: layout de panel web.
 * Barra lateral según el rol y un `<Outlet />` para las páginas del panel.
 * El cierre de sesión se confirma desde aquí, igual en todas las secciones.
 */
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useLogout } from '@agrodoc/features';
import { ConfirmDialog, useTheme } from '@agrodoc/ui';
import { SidebarNav } from '../components/SidebarNav';
import { ROUTES } from '../router/routes';
import { getStyles } from './PanelLayout.styles';

/** Secciones del panel admin y la ruta que activa cada una. */
const ADMIN_SECTIONS = [
    { key: 'dashboard', path: ROUTES.adminDashboard },
    { key: 'users', path: ROUTES.adminUsers },
    { key: 'subscriptions', path: ROUTES.adminSubscriptions },
];

/** Secciones aún sin pantalla. */
const DISABLED_KEYS = ['settings'];

/**
 * @param {'farmer'|'admin'} [variant] Portal de la barra lateral.
 */
export function PanelLayout({ variant = 'admin' }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const navigate = useNavigate();
    const location = useLocation();
    const logout = useLogout();
    const [logoutOpen, setLogoutOpen] = useState(false);

    const activeKey =
        ADMIN_SECTIONS.find(({ path }) => location.pathname.startsWith(path))
            ?.key ?? 'dashboard';

    const handleSelect = (key) => {
        const section = ADMIN_SECTIONS.find((item) => item.key === key);

        if (section) {
            navigate(section.path);
        }
    };

    return (
        <View style={styles.screen}>
            <View style={styles.sidebar}>
                <SidebarNav
                    variant={variant}
                    activeKey={activeKey}
                    disabledKeys={DISABLED_KEYS}
                    onSelect={handleSelect}
                    onLogout={() => setLogoutOpen(true)}
                />
            </View>

            <ScrollView
                testID="admin-dashboard"
                style={styles.main}
                contentContainerStyle={styles.content}
            >
                <Outlet />
            </ScrollView>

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
