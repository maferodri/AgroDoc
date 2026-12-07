/**
 * Documento: átomo ListNavButton.
 * Botón de navegación para listas paginadas: anterior, siguiente o número de
 * página. La variante numérica puede marcarse como activa.
 */
import { useMemo } from 'react';
import { Pressable, Text } from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { LIST_NAV_BUTTON_VARIANTS, getStyles } from './ListNavButton.styles';

/**
 * @param {string} label Texto del botón ("Anterior", "Siguiente" o el número).
 * @param {'previous'|'next'|'number'} [variant] Tipo de botón.
 * @param {boolean} [active] Marca la página actual.
 * @param {boolean} [disabled] Bloquea el botón y lo atenúa.
 * @param {() => void} [onPress] Acción al pulsar.
 */
export function ListNavButton({
    label,
    variant = 'number',
    active = false,
    disabled = false,
    onPress,
    style,
    ...rest
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const resolvedVariant = LIST_NAV_BUTTON_VARIANTS.includes(variant)
        ? variant
        : 'number';
    const isActive = active && !disabled;

    return (
        <Pressable
            {...rest}
            onPress={onPress}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={
                resolvedVariant === 'number' ? `Página ${label}` : label
            }
            accessibilityState={{ disabled }}
            aria-current={isActive ? 'page' : undefined}
            style={({ pressed }) => [
                styles.container,
                resolvedVariant === 'number' && styles.number,
                isActive && styles.active,
                pressed && styles.pressed,
                style,
            ]}
        >
            <Text
                style={[
                    styles.label,
                    isActive && styles.labelActive,
                    disabled && styles.labelDisabled,
                ]}
            >
                {label}
            </Text>
        </Pressable>
    );
}
