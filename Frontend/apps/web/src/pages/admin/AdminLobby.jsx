/**
 * Documento: panel del administrador (web).
 * Compone la barra lateral con el portal de administración y la tabla de
 * usuarios. Desde el menú de acciones de cada fila se cambia el rol o se
 * activa/desactiva el acceso con confirmación. El backend se consume solo a
 * través de @agrodoc/features.
 */
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import {
    useAdminUsers,
    useAuth,
    useLogout,
    useSetUserActive,
    useSetUserRole,
} from '@agrodoc/features';
import { ConfirmDialog, Text, useTheme } from '@agrodoc/ui';
import { ChangeRoleDialog } from '../../components/ChangeRoleDialog';
import { SidebarNav } from '../../components/SidebarNav';
import { UserActionsMenu } from '../../components/UserActionsMenu';
import { UsersList } from '../../components/UsersList';
import { getStyles } from './AdminLobby.styles';

/** Secciones aún sin pantalla: solo Usuarios está habilitado. */
const DISABLED_KEYS = ['dashboard', 'subscriptions', 'settings'];

/** Filas por página de la tabla, según el diseño del panel. */
const PAGE_SIZE = 3;

export default function AdminLobby() {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const { user: currentUser } = useAuth();
    const usersQuery = useAdminUsers();
    const setUserActive = useSetUserActive();
    const setUserRole = useSetUserRole();
    const logout = useLogout();
    const [action, setAction] = useState(null);
    const [page, setPage] = useState(1);
    const [roleDraft, setRoleDraft] = useState(null);

    const users = usersQuery.data ?? [];
    const menuUser = action?.type === 'menu' ? action.user : null;
    const roleUser = action?.type === 'role' ? action.user : null;
    const pendingUser = action?.type === 'toggle' ? action.user : null;
    const isLogout = action?.type === 'logout';
    const isConfirmOpen = Boolean(pendingUser) || isLogout;

    const closeDialog = () => setAction(null);

    const confirmAction = () => {
        if (pendingUser) {
            setUserActive.mutate(
                {
                    userId: pendingUser.id,
                    isActive: !pendingUser.is_active,
                },
                { onSettled: closeDialog }
            );
            return;
        }

        logout.mutate(undefined, { onSettled: closeDialog });
    };

    const confirmRoleChange = (role) => {
        if (!roleUser) {
            return;
        }

        setUserRole.mutate(
            { userId: roleUser.id, role },
            { onSettled: closeDialog }
        );
    };

    return (
        <View style={styles.screen}>
            <View style={styles.sidebar}>
                <SidebarNav
                    variant="admin"
                    activeKey="users"
                    disabledKeys={DISABLED_KEYS}
                    onLogout={() => setAction({ type: 'logout' })}
                />
            </View>

            <ScrollView
                testID="admin-dashboard"
                style={styles.main}
                contentContainerStyle={styles.content}
            >
                <View style={styles.header}>
                    <View style={styles.headerText}>
                        <Text variant="title">Panel de administración</Text>
                        <Text variant="body" color="notselected">
                            {currentUser?.full_name ?? 'Administrador'}
                        </Text>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text variant="subtitle">Usuarios</Text>

                    {usersQuery.isLoading ? (
                        <Text color="notselected">Cargando usuarios…</Text>
                    ) : null}

                    {usersQuery.isError ? (
                        <Text color="danger">
                            No se pudieron cargar los usuarios.
                        </Text>
                    ) : null}

                    {usersQuery.isSuccess ? (
                        <UsersList
                            users={users}
                            page={page}
                            pageSize={PAGE_SIZE}
                            onPageChange={setPage}
                            onOptionsPress={(user, anchor) =>
                                setAction({ type: 'menu', user, anchor })
                            }
                        />
                    ) : null}
                </View>
            </ScrollView>

            <UserActionsMenu
                visible={Boolean(menuUser)}
                user={menuUser}
                anchor={action?.anchor}
                onClose={closeDialog}
                onRoleChange={(user) => {
                    setRoleDraft(user.role);
                    setAction({ type: 'role', user });
                }}
                onToggleActive={(user) =>
                    setAction({ type: 'toggle', user })
                }
            />

            <ChangeRoleDialog
                visible={Boolean(roleUser)}
                user={roleUser}
                selectedRole={roleDraft ?? roleUser?.role}
                onSelectRole={setRoleDraft}
                loading={setUserRole.isPending}
                onConfirm={confirmRoleChange}
                onCancel={closeDialog}
            />

            <ConfirmDialog
                visible={isConfirmOpen}
                title={
                    isLogout
                        ? 'Cerrar sesión'
                        : pendingUser?.is_active
                          ? `Desactivar a ${pendingUser.full_name}`
                          : `Activar a ${pendingUser?.full_name ?? ''}`
                }
                message={
                    isLogout
                        ? '¿Seguro que quieres salir de tu cuenta?'
                        : pendingUser?.is_active
                          ? 'La cuenta no podrá iniciar sesión hasta que vuelvas a activarla.'
                          : 'La cuenta podrá volver a iniciar sesión.'
                }
                confirmLabel={isLogout ? 'Cerrar sesión' : 'Confirmar'}
                destructive={Boolean(pendingUser?.is_active) || isLogout}
                loading={setUserActive.isPending || logout.isPending}
                onConfirm={confirmAction}
                onCancel={closeDialog}
            />
        </View>
    );
}
