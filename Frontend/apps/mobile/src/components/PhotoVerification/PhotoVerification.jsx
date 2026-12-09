/**
 * Documento: organismo de verificación de la foto.
 * La foto ocupa todo el espacio disponible y las acciones quedan fijas en la
 * parte inferior: repetir la captura, subir una imagen (solo web) y usar la foto.
 * Solo existe en móvil.
 */
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { Icon, Text, useTheme } from '@agrodoc/ui';
import { PhotoActionButton } from '../PhotoActionButton/PhotoActionButton';
import { PhotoPreview } from '../PhotoPreview/PhotoPreview';
import { getStyles } from './PhotoVerification.styles';

/**
 * @param {object} photo Fuente de la imagen capturada (`require` o `{ uri }`).
 * @param {() => void} [onRetake] Vuelve a la cámara para repetir la foto.
 * @param {boolean} [galleryDisabled] Deshabilita la subida desde galería.
 * @param {() => void} [onGallery] Abre el selector de archivos (galería).
 * @param {() => void} [onContinue] Continúa al análisis de la imagen.
 */
export function PhotoVerification({
    photo,
    onRetake,
    galleryDisabled = true,
    onGallery,
    onContinue,
    style,
    ...rest
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);

    return (
        <View {...rest} style={[styles.container, style]}>
            <PhotoPreview source={photo} style={styles.preview} />

            <View style={styles.footer}>
                <View style={styles.tip}>
                    <Icon
                        name="bulb"
                        size={theme.typography.fontSize.lg}
                        color={theme.colors.primary}
                    />
                    <View style={styles.tipContent}>
                        <Text variant="label" style={styles.tipTitle}>
                            Buena Iluminación
                        </Text>
                        <Text variant="caption" color="notselected">
                            Evite sombras fuertes y luz solar directa sobre la
                            muestra.
                        </Text>
                    </View>
                </View>

                {/* La galería solo está disponible en web. */}
                {galleryDisabled ? null : (
                    <Pressable
                        onPress={onGallery}
                        accessibilityRole="button"
                        accessibilityLabel="Subir desde galería"
                        style={({ pressed }) => [
                            styles.gallery,
                            pressed && styles.pressed,
                        ]}
                    >
                        <Icon
                            name="imagePlus"
                            size={theme.typography.fontSize.lg}
                            color={theme.colors.primary}
                        />
                        <Text variant="link">Subir desde galería</Text>
                    </Pressable>
                )}

                <View style={styles.actions}>
                    <PhotoActionButton
                        icon="cameraRotate"
                        label="Repetir"
                        onPress={onRetake}
                    />
                    <PhotoActionButton
                        icon="check"
                        label="Usar foto"
                        variant="primary"
                        onPress={onContinue}
                    />
                </View>
            </View>
        </View>
    );
}