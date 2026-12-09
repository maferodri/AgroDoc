/**
 * Documento: pantalla de captura (móvil).
 * Muestra la cámara con un encabezado transparente, la guía de encuadre y
 * los controles de galería y disparo. Recibe el regreso por props.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    AppState,
    Linking,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { StatusBar } from 'expo-status-bar';
import { Button, Icon, Text, useTheme } from '@agrodoc/ui';
import { TopBar } from '../../components/TopBar';
import { pickGalleryPhoto } from '../../config/gallery';
import { getStyles } from './CameraScreen.styles';

/**
 * @param {() => void} onBack Vuelve a la pantalla anterior.
 * @param {(photo: object) => void} [onCapture] Recibe la foto tomada.
 */
export default function CameraScreen({ onBack, onCapture }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const cameraRef = useRef(null);
    const [permission, requestPermission, getPermission] =
        useCameraPermissions();
    const [capturing, setCapturing] = useState(false);
    const [mountError, setMountError] = useState(null);

    // Al volver de los ajustes del sistema se refresca el permiso concedido.
    useEffect(() => {
        if (Platform.OS === 'web') {
            return undefined;
        }

        const subscription = AppState.addEventListener('change', (state) => {
            if (state === 'active') {
                getPermission();
            }
        });

        return () => subscription.remove();
    }, [getPermission]);

    // El permiso se pide desde el botón para poder explicar antes por qué se usa.
    const openSettings = useCallback(() => {
        Linking.openSettings?.();
    }, []);

    const takePhoto = useCallback(async () => {
        // Evita disparos dobles mientras la cámara procesa la captura.
        if (capturing) {
            return;
        }

        setCapturing(true);
        try {
            const photo = await cameraRef.current?.takePictureAsync({
                quality: 0.8,
            });
            if (photo) {
                onCapture?.(photo);
            }
        } catch (error) {
            // En web la cámara lanza si el video aún no tiene datos.
            setMountError(
                error?.message ?? 'La cámara todavía no está lista.'
            );
        } finally {
            setCapturing(false);
        }
    }, [capturing, onCapture]);

    const granted = permission?.granted ?? false;
    // Sin opción de volver a preguntar, el sistema ya bloqueó el permiso.
    const denied =
        !!permission && !permission.granted && permission.canAskAgain === false;
    const isWeb = Platform.OS === 'web';

    // Web: elige una foto de la galería y la trata como captura.
    const pickFromGallery = useCallback(async () => {
        const picked = await pickGalleryPhoto();

        if (picked) {
            onCapture?.(picked);
        }
    }, [onCapture]);

    return (
        <View style={styles.screen}>
            <StatusBar style="light" />

            {granted ? (
                <CameraView
                    ref={cameraRef}
                    style={StyleSheet.absoluteFill}
                    facing="back"
                    onMountError={(event) => {
                        // En web, un fallo de stream dejaría el video vacío.
                        setMountError(
                            event?.nativeEvent?.message ??
                                'No se pudo iniciar la cámara.'
                        );
                    }}
                />
            ) : (
                <ScrollView
                    style={styles.permission}
                    contentContainerStyle={styles.permissionContent}
                    showsVerticalScrollIndicator={false}
                >
                    <View
                        style={[
                            styles.permissionIcon,
                            denied && styles.permissionIconDenied,
                        ]}
                    >
                        <Icon
                            name={denied ? 'settings' : 'camera'}
                            size={theme.size.avatarMd}
                            color={
                                denied
                                    ? theme.colors.text
                                    : theme.colors.textOnPrimary
                            }
                        />
                    </View>

                    <Text variant="title" color="textOnPrimary" align="center">
                        {denied ? 'Cámara bloqueada' : 'Activa la cámara'}
                    </Text>

                    <Text
                        variant="body"
                        color="textOnPrimary"
                        align="center"
                    >
                        {denied
                            ? isWeb
                                ? 'El navegador bloqueó la cámara. Habilítala en los permisos del sitio o sube una foto de tu cultivo.'
                                : 'Activa el permiso de cámara en los ajustes del dispositivo para poder fotografiar tus cultivos.'
                            : 'Usamos la cámara solo para fotografiar hojas y cultivos. La imagen se analiza para detectar posibles enfermedades.'}
                    </Text>

                    <View style={styles.permissionActions}>
                        {denied ? (
                            isWeb ? (
                                <Button
                                    title="Volver a intentar"
                                    fullWidth
                                    onPress={requestPermission}
                                />
                            ) : (
                                <Button
                                    title="Abrir ajustes"
                                    fullWidth
                                    onPress={openSettings}
                                />
                            )
                        ) : (
                            <Button
                                title="Permitir cámara"
                                fullWidth
                                onPress={requestPermission}
                            />
                        )}

                        {/* En web sin cámara, subir un archivo es el camino viable. */}
                        {isWeb ? (
                            <Button
                                title="Subir una foto"
                                variant="secondary"
                                fullWidth
                                onPress={pickFromGallery}
                            />
                        ) : null}
                    </View>
                </ScrollView>
            )}

            <View style={styles.overlay} pointerEvents="box-none">
                <TopBar
                    variant="transparent"
                    title="Captura"
                    leftAction={{
                        icon: 'chevronLeft',
                        label: 'Regresar',
                        onPress: onBack,
                    }}
                />

                {mountError ? (
                    <View style={styles.mountError}>
                        <Text color="textOnPrimary" align="center">
                            {mountError}
                        </Text>
                        {isWeb ? (
                            <Button
                                title="Subir una foto"
                                onPress={pickFromGallery}
                            />
                        ) : null}
                    </View>
                ) : null}

                {granted && !mountError ? (
                    <>
                        <View style={styles.viewfinder} pointerEvents="none">
                            <View
                                style={[styles.corner, styles.cornerTopLeft]}
                            />
                            <View
                                style={[styles.corner, styles.cornerTopRight]}
                            />
                            <View
                                style={[
                                    styles.corner,
                                    styles.cornerBottomLeft,
                                ]}
                            />
                            <View
                                style={[
                                    styles.corner,
                                    styles.cornerBottomRight,
                                ]}
                            />
                        </View>

                        <View style={styles.controls}>
                            {/* La galería es solo web: en nativo no hay picker. */}
                            {isWeb ? (
                                <Pressable
                                    onPress={pickFromGallery}
                                    accessibilityRole="button"
                                    accessibilityLabel="Elegir de la galería"
                                    style={({ pressed }) => [
                                        styles.gallery,
                                        pressed && styles.pressed,
                                    ]}
                                >
                                    <Icon
                                        name="image"
                                        size={theme.typography.fontSize.xxl}
                                        color={theme.colors.textOnPrimary}
                                    />
                                </Pressable>
                            ) : (
                                <View style={styles.gallery}>
                                    <Icon
                                        name="image"
                                        size={theme.typography.fontSize.xxl}
                                        color={theme.colors.textOnPrimary}
                                    />
                                </View>
                            )}
                            <Pressable
                                onPress={takePhoto}
                                disabled={capturing}
                                accessibilityRole="button"
                                accessibilityLabel="Tomar foto"
                                accessibilityState={{ busy: capturing }}
                                style={({ pressed }) => [
                                    styles.shutter,
                                    (pressed || capturing) && styles.pressed,
                                ]}
                            >
                                <View style={styles.shutterInner} />
                            </Pressable>
                        </View>
                    </>
                ) : null}
            </View>
        </View>
    );
}
