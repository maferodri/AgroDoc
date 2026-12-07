/**
 * Documento: átomo Badge.
 * Etiqueta compacta de estado o rol; solo presenta información recibida por
 * props. La prop `dot` agrega el indicador circular usado en estados.
 */
import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { BADGE_VARIANTS, getStyles } from './Badge.styles';

/**
 * @param {'healthy'|'warning'|'danger'|'premium'|'active'|'inactive'|'farmer'|'agronomist'|'admin'} [variant] Estado visual.
 * @param {boolean} [dot] Muestra un punto del color del estado antes del texto.
 * @param {React.ReactNode} children Texto corto del estado.
 */
export function Badge({ children, variant = 'healthy', dot = false }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const resolvedVariant = BADGE_VARIANTS.includes(variant)
        ? variant
        : 'healthy';
    const variantStyle = styles.variant[resolvedVariant];

    return (
        <View
            testID={`badge-${resolvedVariant}`}
            accessibilityRole="text"
            accessibilityLabel={
                typeof children === 'string' ? children : resolvedVariant
            }
            style={[styles.badge, { backgroundColor: variantStyle.backgroundColor }]}
        >
            {dot ? (
                <View
                    testID="badge-dot"
                    style={[
                        styles.dot,
                        { backgroundColor: variantStyle.dotColor ?? variantStyle.color },
                    ]}
                />
            ) : null}
            <Text
                style={[
                    styles.label,
                    { color: variantStyle.color },
                ]}
            >
                {children}
            </Text>
        </View>
    );
}
