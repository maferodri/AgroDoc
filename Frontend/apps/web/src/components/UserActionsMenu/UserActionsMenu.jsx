/**
 * Documento: menú de acciones de usuario (solo web).
 * Tarjeta flotante anclada al botón de tres puntos de la tabla. Ofrece
 * cambiar el rol y activar o desactivar el acceso. Es presentacional: las
 * acciones llegan por props y no conoce la API.
 */
import { useMemo } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { Icon, Text, useTheme } from '@agrodoc/ui';
import { getStyles } from './UserActionsMenu.styles';

/**
 * @param {boolean} visible Controla la apertura del menú.
 * @param {{x: number, y: number, width: number, height: number}} [anchor] Posición del botón que lo abre.
 * @param {object} [user] Usuario sobre el que se actúa.
 * @param {() => void} [onClose] Cierra el menú sin actuar.
 * @param {(user: object) => void} [onRoleChange] Abre el cambio de rol.
 * @param {(user: object) => void} [onToggleActive] Alterna el acceso del usuario.
 */
export function UserActionsMenu({
    visible,
    anchor,
    user,
    onClose,
    onRoleChange,
    onToggleActive,
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const { width, height } = useWindowDimensions();

    if (!visible || !user) {
        return null;
    }

    // El menú se alinea al borde derecho del botón y, si no cabe abajo, sube.
    const right = anchor
        ? Math.max(theme.spacing.sm, width - anchor.x - anchor.width)
        : theme.spacing.lg;
    const top = anchor
        ? Math.min(
              anchor.y + anchor.height + theme.spacing.xs,
              height - theme.spacing.xxl * 3
          )
        : theme.spacing.xl;

    return (
        <View style={styles.overlay}>
            <Pressable
                style={styles.backdrop}
                onPress={onClose}
                accessibilityLabel="Cerrar acciones"
            />
            <View
                accessibilityRole="menu"
                style={[styles.card, { top, right }]}
            >
                <Pressable
                    accessibilityRole="menuitem"
                    accessibilityLabel="Cambiar Rol"
                    onPress={() => {
                        onClose?.();
                        onRoleChange?.(user);
                    }}
                    style={({ pressed }) => [
                        styles.item,
                        pressed && styles.pressed,
                    ]}
                >
                    <Icon
                        name="swap"
                        size={theme.typography.fontSize.xl}
                        color={theme.colors.primary}
                    />
                    <Text style={styles.itemLabel}>Cambiar Rol</Text>
                </Pressable>

                <Pressable
                    accessibilityRole="menuitem"
                    accessibilityLabel={
                        user.is_active
                            ? 'Desactivar Acceso'
                            : 'Activar Acceso'
                    }
                    onPress={() => {
                        onClose?.();
                        onToggleActive?.(user);
                    }}
                    style={({ pressed }) => [
                        styles.item,
                        pressed && styles.pressed,
                    ]}
                >
                    <Icon
                        name={user.is_active ? 'personOff' : 'personCheck'}
                        size={theme.typography.fontSize.xl}
                        color={
                            user.is_active
                                ? theme.colors.danger
                                : theme.colors.primary
                        }
                    />
                    <Text
                        style={[
                            styles.itemLabel,
                            user.is_active
                                ? styles.dangerLabel
                                : styles.primaryLabel,
                        ]}
                    >
                        {user.is_active
                            ? 'Desactivar Acceso'
                            : 'Activar Acceso'}
                    </Text>
                </Pressable>
            </View>
        </View>
    );
}
