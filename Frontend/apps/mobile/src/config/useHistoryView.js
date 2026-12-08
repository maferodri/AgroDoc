/**
 * Documento: integración mínima con el historial del navegador en web.
 * La navegación de la app es por `useState`; este hook empuja una entrada real
 * al navegar y vuelve al estado anterior cuando el usuario pulsa "atrás",
 * sin introducir un router. En nativo es un no-op.
 */
import { useCallback, useEffect } from 'react';
import { Platform } from 'react-native';

const isWeb = Platform.OS === 'web';

/**
 * @param {string} view Vista actual (p. ej. 'home', 'camera').
 * @param {(view: string) => void} setView Cambia la vista.
 * @returns {(view: string) => void} Navegador que empuja historial.
 */
export function useHistoryView(view, setView) {
    // Navega a una vista empujando una entrada para interceptar "atrás".
    const navigate = useCallback(
        (next) => {
            if (isWeb && typeof window !== 'undefined') {
                window.history.pushState({ agrodocView: next }, '', window.location.href);
            }
            setView(next);
        },
        [setView]
    );

    // Escucha "atrás" del navegador y mueve la app a la entrada anterior.
    useEffect(() => {
        if (!isWeb || typeof window === 'undefined') {
            return undefined;
        }

        const onPop = (event) => {
            const state = event.state;

            if (state?.agrodocView) {
                setView(state.agrodocView);
            } else {
                // Sin entrada propia (primera carga): "atrás" vuelve al inicio.
                setView('home');
            }
        };

        window.addEventListener('popstate', onPop);
        return () => window.removeEventListener('popstate', onPop);
    }, [setView]);

    return navigate;
}
