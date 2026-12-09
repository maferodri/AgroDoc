/**
 * Documento: molécula de acción para la vista previa de la foto.
 * Botón con icono y texto en línea; admite variante delineada o rellena.
 * Solo existe en móvil.
 */
import { useMemo } from 'react';
import { Pressable } from 'react-native';
import { Icon, Text, useTheme } from '@agrodoc/ui';
import { getStyles } from './PhotoActionButton.styles';

/**
 * @param {string} icon Nombre del icono del catálogo compartido.
 * @param {string} label Texto del botón.
 * @param {'outline'|'primary'} [variant] Estilo visual del botón.
 * @param {() => void} [onPress] Acción al pulsar el botón.
 * @param {boolean} [disabled] Bloquea la interacción y lo atenúa.
 */
export function PhotoActionButton({
    icon,
    label,
    onPress,
    variant = 'outline',
    disabled = false,
    style,
    ...rest
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const isPrimary = variant === 'primary';
    const contentColor = isPrimary
        ? theme.colors.textOnPrimary
        : theme.colors.primary;

    return (
        <Pressable
            {...rest}
            onPress={onPress}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ disabled }}
            style={({ pressed }) => [
                styles.container,
                styles.variant[variant],
                pressed && styles.pressed,
                disabled && styles.disabled,
                style,
            ]}
        >
            <Icon
                name={icon}
                size={theme.typography.fontSize.lg}
                color={contentColor}
            />
            <Text
                variant="caption"
                color={isPrimary ? 'textOnPrimary' : 'primary'}
                align="center"
                numberOfLines={1}
                style={styles.label}
            >
                {label}
            </Text>
        </Pressable>
    );
}
