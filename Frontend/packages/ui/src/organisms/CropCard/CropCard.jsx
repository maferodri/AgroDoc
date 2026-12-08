/**
 * Documento: organismo CropCard.
 * Tarjeta de cultivo compartida por web y móvil. El fondo no es verde plano:
 * se compone con capas suaves (halo, acentos y hojas de la marca) sobre el
 * color profundo del tema. Solo muestra datos que devuelve `GET /crops`.
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import { Icon } from '../../atoms/Icon/Icon';
import { Text } from '../../atoms/Text/Text';
import { useTheme } from '../../theme/useTheme';
import { getStyles } from './CropCard.styles';

/**
 * @param {string} name Nombre del lote devuelto por el backend.
 * @param {string} [subtitle] Etapa o estado legible del cultivo.
 */
export function CropCard({ name, subtitle, style, ...rest }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const leafSize = theme.spacing.xxl * 3;

    return (
        <View {...rest} style={[styles.container, style]}>
            {/* Capas decorativas: dan profundidad sin fotografía ni verde plano. */}
            <View style={styles.decor} pointerEvents="none">
                <View style={styles.halo} />
                <View style={styles.blob} />
                <View style={styles.accent} />
                <View style={styles.leafBack}>
                    <Icon
                        name="leaf"
                        size={leafSize}
                        color={theme.colors.textOnPrimary}
                    />
                </View>
                <View style={styles.leafFront}>
                    <Icon
                        name="leaf"
                        size={leafSize * 0.6}
                        color={theme.colors.textOnPrimary}
                    />
                </View>
            </View>

            <View style={styles.content}>
                <Text
                    variant="subtitle"
                    color="textOnPrimary"
                    numberOfLines={2}
                >
                    {name}
                </Text>

                {subtitle ? (
                    <Text
                        variant="body"
                        color="textOnPrimary"
                        numberOfLines={1}
                        style={styles.subtitle}
                    >
                        {subtitle}
                    </Text>
                ) : null}

                <View style={styles.divider} />
            </View>
        </View>
    );
}
