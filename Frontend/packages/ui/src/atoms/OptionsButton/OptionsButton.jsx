/**
 * Documento: átomo OptionsButton.
 * Botón de acciones secundarias representado por tres puntos verticales.
 * No abre el menú: la acción llega por props.
 */
import { useMemo } from 'react';
import { Pressable } from 'react-native';
import { Icon } from '../Icon/Icon';
import { useTheme } from '../../theme/useTheme';
import { getStyles } from './OptionsButton.styles';

/**
 * @param {() => void} [onPress] Acción al pulsar.
 * @param {boolean} [disabled] Bloquea el botón y lo atenúa.
 * @param {number} [size] Tamaño del icono en px.
 * @param {string} [accessibilityLabel] Descripción para lectores de pantalla.
 */
export function OptionsButton({
    onPress,
    disabled = false,
    size,
    accessibilityLabel = 'Más opciones',
    style,
    ...rest
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const iconSize = size ?? theme.typography.fontSize.xl;

    return (
        <Pressable
            {...rest}
            onPress={onPress}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ disabled }}
            style={({ pressed }) => [
                styles.container,
                pressed && styles.pressed,
                disabled && styles.disabled,
                style,
            ]}
        >
            <Icon name="moreVertical" size={iconSize} color={theme.colors.text} />
        </Pressable>
    );
}
