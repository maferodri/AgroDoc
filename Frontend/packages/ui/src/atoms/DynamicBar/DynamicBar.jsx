/**
 * Documento: átomo DynamicBar.
 * Barra horizontal con una pista gris y un relleno verde cuyo ancho es
 * paramétrico (0-100). Sirve como base de progreso, carga o cantidad.
 */
import { useEffect, useMemo, useState } from 'react';
import { Animated, View } from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { getStyles } from './DynamicBar.styles';

/**
 * Limita el porcentaje al rango válido para evitar anchos negativos o
 * mayores que la pista.
 * @param {number|string} value Porcentaje recibido.
 */
function clampPercentage(value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return 0;
    return Math.min(100, Math.max(0, numeric));
}

/**
 * @param {number} [value] Porcentaje ocupado por la barra verde (0-100).
 * @param {number} [height] Altura en px; por defecto `theme.size.dynamicBar`.
 * @param {string} [color] Color semántico del relleno; por defecto `primary`.
 * @param {boolean} [accessible] Expone la barra a lectores de pantalla.
 * @param {string} [accessibilityLabel] Descripción para lectores de pantalla.
 * @param {boolean} [animated] Anima el ancho desde 0 hasta `value`.
 */
export function DynamicBar({
    value = 0,
    height,
    color,
    accessible = true,
    style,
    accessibilityLabel,
    animated = false,
    ...rest
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);

    const percentage = clampPercentage(value);
    const barHeight = typeof height === 'number'
        ? height
        : theme.size?.dynamicBar ?? 8;
    const fillColor = color
        ? theme.colors?.[color] ?? theme.colors.primary
        : theme.colors.primary;

    // Ancho animado: interpola sobre un valor 0–100. El relleno estático se
    // mantiene para usos que no piden animación (evita montar Animated).
    const [progress] = useState(() => new Animated.Value(animated ? 0 : percentage));

    useEffect(() => {
        if (!animated) {
            return;
        }

        Animated.timing(progress, {
            toValue: percentage,
            duration: 650,
            useNativeDriver: false,
        }).start();
    }, [animated, percentage, progress]);

    const width = animated
        ? progress.interpolate({
              inputRange: [0, 100],
              outputRange: ['0%', '100%'],
          })
        : `${percentage}%`;

    return (
        <View
            {...rest}
            accessible={accessible}
            accessibilityRole="progressbar"
            accessibilityValue={{
                min: 0,
                max: 100,
                now: Math.round(percentage),
            }}
            accessibilityLabel={accessibilityLabel}
            style={[
                styles.track,
                { height: barHeight },
                style,
            ]}
        >
            <Animated.View
                style={[
                    styles.fill,
                    {
                        width,
                        backgroundColor: fillColor,
                    },
                ]}
            />
        </View>
    );
}
