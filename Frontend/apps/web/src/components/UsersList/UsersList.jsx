/**
 * Documento: organismo UsersList (solo web).
 * Tabla especializada de usuarios: identidad, rol, estado, fecha de ingreso,
 * acciones y paginación. Es presentacional: los datos y acciones llegan por
 * props para reutilizarla luego en el panel de administración.
 */
import { useMemo, useRef } from 'react';
import { ScrollView, View } from 'react-native';
import {
    Avatar,
    Badge,
    ListNavigator,
    OptionsButton,
    Text,
    useTheme,
} from '@agrodoc/ui';
import { getStyles } from './UsersList.styles';

/** Meses abreviados para la columna de fecha de ingreso. */
const MONTHS = [
    'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
    'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic',
];

/** Etiqueta y variante de badge para cada rol del backend. */
const ROLE_BADGES = {
    farmer: { label: 'Agricultor', variant: 'farmer' },
    agronomist: { label: 'Agrónomo', variant: 'agronomist' },
    admin: { label: 'Administrador', variant: 'admin' },
};

/** Formatea la fecha como dos líneas: "12 Oct" / "2023". */
function formatDate(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return '—';
    }

    return `${String(date.getUTCDate()).padStart(2, '0')} ${MONTHS[date.getUTCMonth()]}\n${date.getUTCFullYear()}`;
}

/**
 * Fila de usuario. Mide el botón de acciones para que el menú flotante se
 * ancle a su posición real en la ventana.
 *
 * @param {object} user Usuario de la fila.
 * @param {boolean} [disabled] Oculta las acciones (p. ej. la cuenta propia).
 * @param {(user: object, anchor: object|null) => void} [onOptionsPress]
 */
function UserRow({ user, disabled = false, onOptionsPress }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const actionRef = useRef(null);
    const role = ROLE_BADGES[user.role] ?? {
        label: user.role,
        variant: 'admin',
    };

    const handleOptionsPress = () => {
        const node = actionRef.current;

        if (!node?.measureInWindow) {
            onOptionsPress?.(user, null);
            return;
        }

        node.measureInWindow((x, y, width, height) =>
            onOptionsPress?.(user, { x, y, width, height })
        );
    };

    return (
        <View style={styles.row}>
            <View style={[styles.cell, styles.name]}>
                <Avatar
                    name={user.full_name}
                    size="md"
                    accessibilityLabel={`Avatar de ${user.full_name}`}
                />
                <Text style={styles.userName} numberOfLines={2}>
                    {user.full_name}
                </Text>
            </View>

            <View style={[styles.cell, styles.email]}>
                <Text style={styles.userEmail} numberOfLines={2}>
                    {user.email}
                </Text>
            </View>

            <View style={[styles.cell, styles.role]}>
                <Badge variant={role.variant}>{role.label}</Badge>
            </View>

            <View style={[styles.cell, styles.status]}>
                <Badge variant={user.is_active ? 'active' : 'inactive'} dot>
                    {user.is_active ? 'ACTIVO' : 'INACTIVO'}
                </Badge>
            </View>

            <View style={[styles.cell, styles.date]}>
                <Text style={styles.dateText}>
                    {formatDate(user.created_at)}
                </Text>
            </View>

            <View
                ref={actionRef}
                collapsable={false}
                style={[styles.cell, styles.actions]}
            >
                {disabled ? (
                    <Text variant="caption" color="notselected">
                        Tu cuenta
                    </Text>
                ) : (
                    <OptionsButton
                        accessibilityLabel={`Opciones de ${user.full_name}`}
                        onPress={handleOptionsPress}
                    />
                )}
            </View>
        </View>
    );
}

/**
 * @param {object[]} [users] Lista completa de usuarios.
 * @param {number} [page] Página actual (1-based).
 * @param {number} [pageSize] Usuarios por página.
 * @param {(page: number) => void} [onPageChange] Cambia la página.
 * @param {string[]} [disabledUserIds] Usuarios sin acciones (la cuenta propia).
 * @param {(user: object, anchor: object|null) => void} [onOptionsPress] Abre las opciones de un usuario.
 */
export function UsersList({
    users = [],
    page = 1,
    pageSize = 3,
    onPageChange,
    disabledUserIds = [],
    onOptionsPress,
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const total = users.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const currentPage = Math.min(Math.max(page, 1), totalPages);
    const start = total === 0 ? 0 : (currentPage - 1) * pageSize + 1;
    const end = Math.min(currentPage * pageSize, total);
    const visibleUsers = users.slice(start === 0 ? 0 : start - 1, end);

    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
        >
            <View testID="users-list" style={styles.container}>
                <View style={styles.headerRow}>
                    <View style={styles.name}>
                        <Text style={styles.headerLabel}>NOMBRE</Text>
                    </View>
                    <View style={styles.email}>
                        <Text style={styles.headerLabel}>EMAIL</Text>
                    </View>
                    <View style={styles.role}>
                        <Text style={styles.headerLabel}>ROL</Text>
                    </View>
                    <View style={styles.status}>
                        <Text style={styles.headerLabel}>ESTADO</Text>
                    </View>
                    <View style={styles.date}>
                        <Text style={styles.headerLabel}>
                            {'FECHA DE\nINGRESO'}
                        </Text>
                    </View>
                    <View style={styles.actions}>
                        <Text style={styles.headerLabel}>ACCIONES</Text>
                    </View>
                </View>

                {visibleUsers.length === 0 ? (
                    <View style={styles.emptyRow}>
                        <Text color="notselected">
                            No hay usuarios registrados.
                        </Text>
                    </View>
                ) : (
                    visibleUsers.map((user) => (
                        <UserRow
                            key={user.id}
                            user={user}
                            disabled={disabledUserIds.includes(user.id)}
                            onOptionsPress={onOptionsPress}
                        />
                    ))
                )}

                <View style={styles.footer}>
                    <Text style={styles.footerText}>
                        Mostrando {start} a {end} de {total}{' '}
                        {total === 1 ? 'usuario' : 'usuarios'}
                    </Text>

                    <ListNavigator
                        page={currentPage}
                        totalPages={totalPages}
                        onChange={onPageChange}
                    />
                </View>
            </View>
        </ScrollView>
    );
}
