/**
 * Documento: hoja inferior reutilizable (móvil).
 * Presenta un modal transparente cuyo fondo oscuro aparece con fade y cuyo
 * panel sube desde abajo. Tocar fuera del panel lo cierra. En web respeta el
 * ancho de teléfono inyectado por el portal de modales.
 */
import { useEffect, useMemo, useState } from 'react';
import { Animated, Modal, Pressable, View } from 'react-native';
import { useTheme } from '@agrodoc/ui';
import { getStyles } from './BottomSheet.styles';

/**
 * @param {boolean} visible Controla la apertura.
 * @param {() => void} [onClose] Cierra la hoja (fondo o botón atrás).
 * @param {React.ReactNode} children Contenido del panel.
 * @param {object} [style] Estilo extra del panel.
 * @param {string} [testID] Identificador del panel.
 */
export function BottomSheet({ visible, onClose, children, style, testID }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    // Progreso de la animación: 0 oculto, 1 visible.
    const [progress] = useState(() => new Animated.Value(0));

    useEffect(() => {
        if (!visible) {
            progress.setValue(0);
            return undefined;
        }

        const animation = Animated.timing(progress, {
            toValue: 1,
            duration: 250,
            useNativeDriver: false,
        });
        animation.start();

        return () => animation.stop();
    }, [visible, progress]);

    const translateY = progress.interpolate({
        inputRange: [0, 1],
        outputRange: [40, 0],
    });

    return (
        <Modal
            visible={visible}
            transparent
            animationType="none"
            onRequestClose={onClose}
        >
            <Animated.View style={[styles.backdrop, { opacity: progress }]}>
                {/* Zona exterior: cierra la hoja al tocarla. */}
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Cerrar"
                    style={styles.outside}
                    onPress={onClose}
                />

                <Animated.View
                    testID={testID}
                    accessibilityViewIsModal
                    style={[
                        styles.sheet,
                        { transform: [{ translateY }] },
                        style,
                    ]}
                >
                    <View style={styles.grabber} />
                    {children}
                </Animated.View>
            </Animated.View>
        </Modal>
    );
}
