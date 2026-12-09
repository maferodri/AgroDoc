/**
 * Documento: organismo CropCard.
 * Tarjeta de cultivo compartida por web y móvil. El fondo no es verde plano:
 * se compone con capas suaves (halo y acentos de la marca) sobre el color
 * profundo del tema. Muestra el lote, su etapa/estado, el tipo de cultivo y
 * una ilustración local según ese tipo. Solo usa datos de `GET /crops` y el
 * catálogo de `GET /crop-types`.
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import { Text } from '../../atoms/Text/Text';
import { useTheme } from '../../theme/useTheme';
import { CropTypeArtwork } from './CropTypeArtwork';
import { getStyles } from './CropCard.styles';

/**
 * @param {string} name Nombre del lote devuelto por el backend.
 * @param {string} [subtitle] Etapa o estado legible del cultivo.
 * @param {string} [typeName] Nombre legible del tipo (`Café`, `Maíz`, `Frijol`).
 * @param {string} [typeCode] Código del tipo para elegir la ilustración.
 */
export function CropCard({ name, subtitle, typeName, typeCode, style, ...rest }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);

    return (
        <View {...rest} style={[styles.container, style]}>
            {/* Capas decorativas: dan profundidad sin fotografía ni verde plano. */}
            <View style={styles.decor} pointerEvents="none">
                <View style={styles.halo} />
                <View style={styles.blob} />
                <View style={styles.accent} />
            </View>

            <View style={styles.content}>
                <View style={styles.head}>
                    <View style={styles.headText}>
                        {typeName ? (
                            <View style={styles.typeChip}>
                                <Text
                                    variant="label"
                                    color="textOnPrimary"
                                    numberOfLines={1}
                                >
                                    {typeName}
                                </Text>
                            </View>
                        ) : null}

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
                    </View>

                    {/* Ilustración decorativa del tipo; el nombre ya está en el chip. */}
                    <View
                        style={styles.artwork}
                        pointerEvents="none"
                        accessibilityElementsHidden
                        importantForAccessibility="no-hide-descendants"
                    >
                        <CropTypeArtwork
                            typeCode={typeCode}
                            size={theme.spacing.xxl}
                            color={theme.colors.textOnPrimary}
                        />
                    </View>
                </View>

                <View style={styles.divider} />
            </View>
        </View>
    );
}
