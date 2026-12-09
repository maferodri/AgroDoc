/**
 * Documento: página de usuarios del administrador (web).
 * Lista las cuentas, permite filtrarlas por rol, estado y texto, cambiar el
 * rol, activar/desactivar el acceso con confirmación y completar el perfil
 * profesional cuando una cuenta pasa a agrónomo.
 */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import {
    useAdminUsers,
    useAuth,
    useSetUserActive,
    useSetUserRole,
    useUpdateAgronomistProfile,
} from '@agrodoc/features';
import { ConfirmDialog, Input, Text, useTheme } from '@agrodoc/ui';
import { AgronomistProfileDialog } from '../../components/AgronomistProfileDialog';
import { ChangeRoleDialog } from '../../components/ChangeRoleDialog';
import { UserActionsMenu } from '../../components/UserActionsMenu';
import { UsersList } from '../../components/UsersList';
import { getStyles } from './UsersPage.styles';

/** Filas por página de la tabla. */
const PAGE_SIZE = 3;

const ROLE_FILTERS = [
    { value: 'all', label: 'Todos' },
    { value: 'farmer', label: 'Agricultores' },
    { value: 'agronomist', label: 'Agrónomos' },
    { value: 'admin', label: 'Administradores' },
];

const STATUS_FILTERS = [
    { value: 'all', label: 'Todos' },
    { value: 'active', label: 'Activos' },
    { value: 'inactive', label: 'Inactivos' },
];

/** Botón de filtro con estado seleccionado. */
function FilterChip({ label, selected, onPress }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            onPress={onPress}
            style={({ pressed }) => [
                styles.chip,
                selected && styles.chipSelected,
                pressed && { opacity: 0.8 },
            ]}
        >
            <Text
                variant="caption"
                color={selected ? 'textOnPrimary' : 'text'}
            >
                {label}
            </Text>
        </Pressable>
    );
}

export default function UsersPage() {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const { user: currentUser } = useAuth();
    const usersQuery = useAdminUsers();
    const setUserActive = useSetUserActive();
    const setUserRole = useSetUserRole();
    const updateProfile = useUpdateAgronomistProfile();

    const [action, setAction] = useState(null);
    const [page, setPage] = useState(1);
    const [roleDraft, setRoleDraft] = useState(null);
    const [profileUser, setProfileUser] = useState(null);
    const [roleFilter, setRoleFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [search, setSearch] = useState('');

    const users = usersQuery.data;
    const menuUser = action?.type === 'menu' ? action.user : null;
    const roleUser = action?.type === 'role' ? action.user : null;
    const pendingUser = action?.type === 'toggle' ? action.user : null;
    const isConfirmOpen = Boolean(pendingUser);

    const filteredUsers = useMemo(() => {
        const query = search.trim().toLowerCase();

        return (users ?? []).filter((user) => {
            if (roleFilter !== 'all' && user.role !== roleFilter) {
                return false;
            }
            if (statusFilter === 'active' && !user.is_active) {
                return false;
            }
            if (statusFilter === 'inactive' && user.is_active) {
                return false;
            }
            if (
                query &&
                !`${user.full_name} ${user.email}`
                    .toLowerCase()
                    .includes(query)
            ) {
                return false;
            }
            return true;
        });
    }, [users, roleFilter, statusFilter, search]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredUsers.length / PAGE_SIZE)
    );
    const safePage = Math.min(page, totalPages);
    const changeFilter = (setter) => (value) => {
        setter(value);
        setPage(1);
    };

    const closeDialog = () => {
        setUserActive.reset();
        setAction(null);
    };

    const openToggle = (user) => {
        setUserActive.reset();
        setAction({ type: 'toggle', user });
    };

    const confirmAction = () => {
        if (!pendingUser) {
            return;
        }

        setUserActive.mutate(
            { userId: pendingUser.id, isActive: !pendingUser.is_active },
            { onSuccess: closeDialog }
        );
    };

    const confirmRoleChange = (role) => {
        if (!roleUser) {
            return;
        }

        setUserRole.mutate(
            { userId: roleUser.id, role },
            {
                onSuccess: (updated) => {
                    updateProfile.reset();
                    if (role === 'agronomist') {
                        setProfileUser(updated);
                    }
                },
                onSettled: closeDialog,
            }
        );
    };

    const saveProfile = ({ specialty, license_number }) => {
        if (!profileUser) {
            return;
        }

        updateProfile.mutate(
            {
                userId: profileUser.id,
                specialty: specialty || null,
                license_number: license_number || null,
            },
            { onSuccess: () => setProfileUser(null) }
        );
    };

    return (
        <>
            <View style={styles.header}>
                <View style={styles.headerText}>
                    <Text variant="title">Usuarios</Text>
                    <Text variant="body" color="notselected">
                        Cambia roles y controla el acceso de las cuentas.
                    </Text>
                </View>
            </View>

            <View style={styles.filters}>
                <View style={styles.filterRow}>
                    <View style={styles.search}>
                        <Input
                            placeholder="Buscar por nombre o correo"
                            value={search}
                            onChangeText={changeFilter(setSearch)}
                        />
                    </View>

                    <View style={styles.chips}>
                        {ROLE_FILTERS.map((filter) => (
                            <FilterChip
                                key={filter.value}
                                label={filter.label}
                                selected={roleFilter === filter.value}
                                onPress={() =>
                                    changeFilter(setRoleFilter)(filter.value)
                                }
                            />
                        ))}
                    </View>

                    <View style={styles.chips}>
                        {STATUS_FILTERS.map((filter) => (
                            <FilterChip
                                key={filter.value}
                                label={filter.label}
                                selected={statusFilter === filter.value}
                                onPress={() =>
                                    changeFilter(setStatusFilter)(filter.value)
                                }
                            />
                        ))}
                    </View>
                </View>
            </View>

            <View style={styles.section}>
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
                        users={filteredUsers}
                        page={safePage}
                        pageSize={PAGE_SIZE}
                        onPageChange={setPage}
                        disabledUserIds={currentUser ? [currentUser.id] : []}
                        onOptionsPress={(user, anchor) =>
                            setAction({ type: 'menu', user, anchor })
                        }
                    />
                ) : null}
            </View>

            <UserActionsMenu
                visible={Boolean(menuUser)}
                user={menuUser}
                anchor={action?.anchor}
                onClose={closeDialog}
                onRoleChange={(user) => {
                    setRoleDraft(user.role);
                    setAction({ type: 'role', user });
                }}
                onToggleActive={openToggle}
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

            {profileUser ? (
                <AgronomistProfileDialog
                    visible
                    user={profileUser}
                    loading={updateProfile.isPending}
                    error={
                        updateProfile.isError
                            ? 'No se pudo guardar el perfil. Inténtalo de nuevo.'
                            : null
                    }
                    onSave={saveProfile}
                    onCancel={() => setProfileUser(null)}
                />
            ) : null}

            <ConfirmDialog
                visible={isConfirmOpen}
                title={
                    pendingUser?.is_active
                        ? `Desactivar a ${pendingUser.full_name}`
                        : `Activar a ${pendingUser?.full_name ?? ''}`
                }
                message={
                    pendingUser?.is_active
                        ? 'La cuenta no podrá iniciar sesión hasta que vuelvas a activarla.'
                        : 'La cuenta podrá volver a iniciar sesión.'
                }
                confirmLabel="Confirmar"
                destructive={Boolean(pendingUser?.is_active)}
                loading={setUserActive.isPending}
                error={
                    setUserActive.isError
                        ? (setUserActive.error?.message ??
                          'No se pudo actualizar el acceso. Inténtalo de nuevo.')
                        : null
                }
                onConfirm={confirmAction}
                onCancel={closeDialog}
            />
        </>
    );
}
