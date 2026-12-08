/**
 * Documento: modal del estado del análisis de la foto.
 * Muestra un indicador de carga mientras el backend clasifica la imagen y un
 * check cuando la respuesta llega. Al terminar, «Continuar» lleva a la
 * pantalla de resultados. Solo existe en móvil.
 */
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Animated, Modal, View } from 'react-native';
import { Button, Icon, Text, useTheme } from '@agrodoc/ui';
import { getStyles } from './AnalysisModal.styles';

/**
 * @param {boolean} visible Controla la apertura del modal.
 * @param {'loading'|'success'} status Estado del análisis.
 * @param {() => void} [onContinue] Continúa a la pantalla de resultados.
 */
export function AnalysisModal({ visible, status = 'loading', onContinue }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const loading = status !== 'success';

    // Latido suave del círculo mientras el modelo analiza.
    const [pulse] = useState(() => new Animated.Value(1));

    useEffect(() => {
        if (!visible || !loading) {
            pulse.setValue(1);
            return undefined;
        }

        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(pulse, {
                    toValue: 1.08,
                    duration: 700,
                    useNativeDriver: false,
                }),
                Animated.timing(pulse, {
                    toValue: 1,
                    duration: 700,
                    useNativeDriver: false,
                }),
            ])
        );
        loop.start();

        return () => loop.stop();
    }, [visible, loading, pulse]);

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            // El botón atrás no cancela la petición en curso.
            onRequestClose={() => {}}
        >
            <View style={styles.backdrop}>
                <View
                    accessibilityRole="alert"
                    accessibilityViewIsModal
                    style={styles.card}
                >
                    <Animated.View
                        style={[styles.badge, { transform: [{ scale: pulse }] }]}
                    >
                        {loading ? (
                            <ActivityIndicator
                                testID="analysis-loading"
                                size="large"
                                color={theme.colors.textOnPrimary}
                            />
                        ) : (
                            <Icon
                                name="check"
                                size={theme.typography.fontSize.xxxl}
                                color={theme.colors.textOnPrimary}
                            />
                        )}
                    </Animated.View>

                    <Text variant="title" color="primary" align="center">
                        {loading
                            ? 'Analizando Imagen...'
                            : 'Análisis Finalizado Con Éxito'}
                    </Text>

                    <Button
                        title="Continuar"
                        fullWidth
                        disabled={loading}
                        onPress={onContinue}
                    />
                </View>
            </View>
        </Modal>
    );
}
