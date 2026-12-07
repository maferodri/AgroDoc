/**
 * Documento: diálogo de cambio de rol de usuario (solo web).
 * Muestra los roles disponibles con su descripción y exige confirmación.
 * Es presentacional: el rol elegido y el estado de guardado llegan por props.
 */
import { useMemo } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { Button, Icon, Text, useTheme } from '@agrodoc/ui';
import { getStyles } from './ChangeRoleDialog.styles';

/** Roles asignables y el texto que explica cada uno en el panel. */
const ROLE_OPTIONS = [
    {
        value: 'agronomist',
        icon: 'agronomist',
        title: 'Agrónomo',
        description: 'Acceso a diagnósticos técnicos y gestión de lotes.',
    },
    {
        value: 'farmer',
        icon: 'tractor',
        title: 'Agricultor',
        description: 'Visualización de reportes y registro de actividades.',
    },
    {
        value: 'admin',
        icon: 'shieldUser',
        title: 'Administrador',
        description: 'Control total de usuarios, finanzas y configuración.',
    },
];

/** shortcut: el rol de agrónomo aún no se asigna desde el panel, habilitarlo aquí. */
const DISABLED_ROLES = ['agronomist'];

/**
 * @param {boolean} visible Controla la apertura del diálogo.
 * @param {object} [user] Usuario cuyo rol se cambia.
 * @param {string} [selectedRole] Rol marcado actualmente.
 * @param {(role: string) => void} [onSelectRole] Marca otro rol.
 * @param {boolean} [loading] Deshabilita las acciones mientras se guarda.
 * @param {(role: string) => void} [onConfirm] Confirma el rol elegido.
 * @param {() => void} [onCancel] Cierra sin cambiar el rol.
 */
export function ChangeRoleDialog({
    visible,
    user,
    selectedRole,
    onSelectRole,
    loading = false,
    onConfirm,
    onCancel,
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const selected = selectedRole ?? user?.role ?? 'farmer';
    const isSameRole = selected === user?.role;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onCancel}
        >
            <View style={styles.backdrop}>
                <View
                    testID="change-role-dialog"
                    accessibilityViewIsModal
                    style={styles.card}
                >
                    <View style={styles.header}>
                        <View style={styles.headerText}>
                            <Text style={styles.title}>Cambiar Rol</Text>
                            <Text style={styles.subtitle}>
                                Selecciona el nuevo rol para el usuario.
                            </Text>
                        </View>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Cerrar"
                            onPress={onCancel}
                            style={({ pressed }) => [
                                styles.closeButton,
                                pressed && styles.pressed,
                            ]}
                        >
                            <Icon
                                name="close"
                                size={theme.typography.fontSize.lg}
                                color={theme.colors.text}
                            />
                        </Pressable>
                    </View>

                    <View
                        accessibilityRole="radiogroup"
                        accessibilityLabel="Roles disponibles"
                        style={styles.options}
                    >
                        {ROLE_OPTIONS.map((option) => {
                            const disabled =
                                loading ||
                                DISABLED_ROLES.includes(option.value);
                            const isSelected = selected === option.value;

                            return (
                                <Pressable
                                    key={option.value}
                                    accessibilityRole="radio"
                                    accessibilityLabel={option.title}
                                    accessibilityState={{
                                        selected: isSelected,
                                        disabled,
                                    }}
                                    disabled={disabled}
                                    onPress={() => onSelectRole?.(option.value)}
                                    style={({ pressed }) => [
                                        styles.option,
                                        isSelected && styles.optionSelected,
                                        disabled && styles.optionDisabled,
                                        pressed && styles.pressed,
                                    ]}
                                >
                                    <View
                                        style={[
                                            styles.optionIcon,
                                            isSelected &&
                                                styles.optionIconSelected,
                                        ]}
                                    >
                                        <Icon
                                            name={option.icon}
                                            size={theme.typography.fontSize.xl}
                                            color={
                                                isSelected
                                                    ? theme.colors.textOnPrimary
                                                    : theme.colors.text
                                            }
                                        />
                                    </View>

                                    <View style={styles.optionText}>
                                        <Text style={styles.optionTitle}>
                                            {option.title}
                                        </Text>
                                        <Text style={styles.optionDescription}>
                                            {option.description}
                                        </Text>
                                    </View>

                                    {isSelected ? (
                                        <Icon
                                            name="checkCircle"
                                            size={theme.typography.fontSize.xl}
                                            color={theme.colors.primary}
                                        />
                                    ) : null}
                                </Pressable>
                            );
                        })}
                    </View>

                    <View style={styles.footer}>
                        <Button
                            title="Cancelar"
                            variant="outline"
                            onPress={onCancel}
                            disabled={loading}
                        />
                        <Button
                            title="Confirmar Cambio"
                            variant="primary"
                            onPress={() => onConfirm?.(selected)}
                            loading={loading}
                            disabled={isSameRole}
                        />
                    </View>
                </View>
            </View>
        </Modal>
    );
}
