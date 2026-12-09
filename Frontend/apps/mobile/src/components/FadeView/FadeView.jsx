/**
 * Documento: transición de entrada de pantalla (fade-in + leve subida).
 * Se monta con cada vista para que el cambio entre pantallas sea fluido y
 * consistente. Usa `Animated` puro de React Native; no depende de
 * `useNativeDriver` (que en web no aplica a todas las props).
 */
import { useEffect, useState } from 'react';
import { Animated } from 'react-native';

/** Duración por defecto de la transición entre pantallas. */
export const SCREEN_TRANSITION_MS = 250;

/**
 * @param {React.ReactNode} children Contenido que aparece con transición.
 * @param {object} [style] Estilo del contenedor animado.
 * @param {number} [duration] Duración de la animación en ms.
 */
export function FadeView({
    children,
    style,
    duration = SCREEN_TRANSITION_MS,
    ...rest
}) {
    // `Animated.Value` estable: se crea una vez con `useState`.
    const [progress] = useState(() => new Animated.Value(0));

    useEffect(() => {
        const animation = Animated.timing(progress, {
            toValue: 1,
            duration,
            useNativeDriver: false,
        });
        animation.start();

        return () => animation.stop();
    }, [duration, progress]);

    const translateY = progress.interpolate({
        inputRange: [0, 1],
        outputRange: [12, 0],
    });

    return (
        <Animated.View
            {...rest}
            style={[
                { flex: 1, opacity: progress, transform: [{ translateY }] },
                style,
            ]}
        >
            {children}
        </Animated.View>
    );
}
