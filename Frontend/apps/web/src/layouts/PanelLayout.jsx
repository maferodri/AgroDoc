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

/** Secciones de cada portal y la ruta que activa cada una. */
const PANEL_SECTIONS = {
    admin: [
        { key: 'dashboard', path: ROUTES.adminDashboard },
        { key: 'users', path: ROUTES.adminUsers },
        { key: 'subscriptions', path: ROUTES.adminSubscriptions },
    ],
    agronomist: [{ key: 'inbox', path: ROUTES.agronomistInbox }],
};

/** Secciones aún sin pantalla. */
const DISABLED_KEYS = ['settings'];

/**
 * @param {'admin'|'agronomist'} [variant] Portal de la barra lateral.
 */
export function PanelLayout({ variant = 'admin' }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const navigate = useNavigate();
    const location = useLocation();
    const logout = useLogout();
    const [logoutOpen, setLogoutOpen] = useState(false);
    const sections = PANEL_SECTIONS[variant] ?? PANEL_SECTIONS.admin;

    const activeKey =
        sections.find(({ path }) => location.pathname.startsWith(path))?.key ??
        sections[0].key;

    const handleSelect = (key) => {
        const section = sections.find((item) => item.key === key);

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
                testID={`${variant}-panel`}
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
