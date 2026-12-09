/**
 * Documento: layout de panel web.
 * Barra lateral según el rol, barra superior del agrónomo y un `<Outlet />` para
 * las páginas del panel. El cierre de sesión se confirma desde aquí.
 */
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, useLogout } from '@agrodoc/features';
import { ConfirmDialog, useTheme } from '@agrodoc/ui';
import { SidebarNav } from '../components/SidebarNav';
import { TopBar } from '../components/TopBar';
import { ROUTES } from '../router/routes';
import { getStyles } from './PanelLayout.styles';

/** Secciones del panel admin y la ruta que activa cada una. */
const ADMIN_SECTIONS = [
    { key: 'dashboard', path: ROUTES.adminDashboard },
    { key: 'users', path: ROUTES.adminUsers },
    { key: 'subscriptions', path: ROUTES.adminSubscriptions },
];

/** Secciones del portal del agrónomo y la ruta que activa cada una. */
const AGRONOMIST_SECTIONS = [
    { key: 'inbox', path: ROUTES.agronomistInbox },
    { key: 'history', path: ROUTES.agronomistHistory },
];

/** Secciones aún sin pantalla. */
const DISABLED_KEYS = ['settings'];

/** Clave sin sección: el perfil del agrónomo se abre desde la topbar. */
const PROFILE_KEY = 'profile';

/**
 * @param {'admin'|'agronomist'} [variant] Portal de la barra lateral.
 */
export function PanelLayout({ variant = 'admin' }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();
    const logout = useLogout();
    const [logoutOpen, setLogoutOpen] = useState(false);

    const isAgronomist = variant === 'agronomist';
    const sections = isAgronomist ? AGRONOMIST_SECTIONS : ADMIN_SECTIONS;

    const activeKey =
        sections.find(({ path }) => location.pathname.startsWith(path))?.key ??
        (isAgronomist ? PROFILE_KEY : 'dashboard');

    // El detalle de una consulta vive dentro de la bandeja: la topbar regresa.
    const isConsultation = location.pathname.startsWith(
        `${ROUTES.agronomistInbox}/`
    );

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

            <View style={styles.main}>
                {isAgronomist ? (
                    <TopBar
                        userName={user?.full_name}
                        onBack={
                            isConsultation
                                ? () => navigate(ROUTES.agronomistInbox)
                                : undefined
                        }
                        onProfile={() => navigate(ROUTES.agronomistProfile)}
                    />
                ) : null}

                <ScrollView
                    testID="admin-dashboard"
                    style={styles.scroll}
                    contentContainerStyle={styles.content}
                >
                    {/* La `key` por ruta reinicia la entrada al navegar entre
                        secciones del panel (agrónomo y admin). */}
                    <View
                        key={location.pathname}
                        testID="page-transition"
                        dataSet={{ pageEnter: true }}
                        style={styles.transition}
                    >
                        <Outlet />
                    </View>
                </ScrollView>
            </View>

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
