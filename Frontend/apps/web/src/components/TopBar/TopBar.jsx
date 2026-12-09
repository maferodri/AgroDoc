/**
 * Documento: barra superior de las pantallas web del agricultor.
 * Regreso opcional, notificaciones deshabilitadas y avatar con iniciales.
 * Es exclusiva de web; por eso vive en la app y no en @agrodoc/ui.
 */
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { Avatar, Icon, useTheme } from '@agrodoc/ui';
import { getStyles } from './TopBar.styles';

/**
 * @param {() => void} [onBack] Acción del botón de regreso; si falta no se dibuja.
 * @param {() => void} [onProfile] Abre el perfil al tocar el avatar; si falta el avatar no es interactivo.
 * @param {string} [userName] Nombre que produce las iniciales del avatar.
 */
export function TopBar({ onBack, onProfile, userName }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const avatar = (
        <Avatar
            name={userName}
            size="sm"
            variant="ring"
            accessibilityLabel={`Avatar de ${userName ?? 'Agricultor'}`}
        />
    );

    return (
        <View style={styles.container}>
            {onBack ? (
                <Pressable
                    onPress={onBack}
                    accessibilityRole="button"
                    accessibilityLabel="Regresar"
                    style={({ pressed }) => [
                        styles.iconButton,
                        pressed && styles.pressed,
                    ]}
                >
                    <Icon
                        name="chevronLeft"
                        size={theme.typography.fontSize.xl}
                        color={theme.colors.primary}
                    />
                </Pressable>
            ) : (
                <View style={styles.iconButton} />
            )}

            <View style={styles.account}>
                {/* Las notificaciones llegan en una épica posterior. */}
                <Pressable
                    disabled
                    accessibilityRole="button"
                    accessibilityLabel="Notificaciones"
                    accessibilityState={{ disabled: true }}
                    style={styles.iconButton}
                >
                    <Icon
                        name="bell"
                        size={theme.typography.fontSize.lg}
                        color={theme.colors.notselected}
                    />
                </Pressable>
                {onProfile ? (
                    <Pressable
                        onPress={onProfile}
                        accessibilityRole="button"
                        accessibilityLabel="Mi perfil"
                        style={({ pressed }) => pressed && styles.pressed}
                    >
                        {avatar}
                    </Pressable>
                ) : (
                    avatar
                )}
            </View>
        </View>
    );
}
