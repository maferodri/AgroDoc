/**
 * Documento: vista con entrada suave (fade-in + leve subida).
 * Envuelve el contenido de una pantalla al montarse para que el cambio entre
 * vistas no sea abrupto. Usa `Animated` puro de React Native; no depende de
 * `useNativeDriver` (que en web no aplica a todas las props).
 */
import { useEffect, useState } from 'react';
import { Animated } from 'react-native';

/**
 * @param {React.ReactNode} children Contenido que aparece con transición.
 * @param {object} [style] Estilo del contenedor animado.
 * @param {number} [duration] Duración de la animación en ms.
 */
export function FadeView({ children, style, duration = 220, ...rest }) {
    // `Animated.Value` estable: se crea una vez con `useState`.
    const [progress] = useState(() => new Animated.Value(0));

    useEffect(() => {
        Animated.timing(progress, {
            toValue: 1,
            duration,
            useNativeDriver: false,
        }).start();
    }, [duration, progress]);

    const translateY = progress.interpolate({
        inputRange: [0, 1],
        outputRange: [8, 0],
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
