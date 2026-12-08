/**
 * Documento: notificaciones push del agrónomo (móvil).
 * Pide permiso, registra el token de Expo en el backend al iniciar sesión y
 * expone la consulta asociada cuando el usuario toca una notificación, incluso
 * cuando la app arranca desde cero.
 */
import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { registerDeviceToken, useAuthStore } from '@agrodoc/features';

const isNative = Platform.OS !== 'web';
const CHANNEL_ID = 'consultas';

/** Muestra la notificación como banner/lista cuando la app está abierta. */
function configureNotificationHandler() {
    Notifications.setNotificationHandler({
        handleNotification: async () => ({
            shouldShowBanner: true,
            shouldShowList: true,
            shouldPlaySound: false,
            shouldSetBadge: false,
        }),
    });
}

/**
 * Obtiene el token de Expo Push y lo registra en el backend.
 * Devuelve `null` sin lanzar si no hay permiso, plataforma o projectId.
 *
 * @param {string} accessToken Token Bearer de la sesión.
 * @returns {Promise<string|null>} Token registrado o `null`.
 */
export async function registerForPushNotificationsAsync(accessToken) {
    if (!isNative || !accessToken) {
        return null;
    }

    // En Android 13+ el canal debe existir antes de pedir permiso/token.
    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
            name: 'Consultas',
            importance: Notifications.AndroidImportance.HIGH,
            vibrationPattern: [0, 250, 250, 250],
        });
    }

    const current = await Notifications.getPermissionsAsync();
    let status = current.status;

    if (status !== 'granted') {
        status = (await Notifications.requestPermissionsAsync()).status;
    }

    if (status !== 'granted') {
        return null;
    }

    const projectId =
        Constants.expoConfig?.extra?.eas?.projectId ??
        Constants.easConfig?.projectId;

    if (!projectId) {
        console.warn(
            '[push] Falta extra.eas.projectId en app.json; no se puede obtener el token de Expo.'
        );
        return null;
    }

    const { data: token } = await Notifications.getExpoPushTokenAsync({
        projectId,
    });

    await registerDeviceToken(
        { token, platform: Platform.OS === 'ios' ? 'ios' : 'android' },
        { accessToken }
    );

    return token;
}

/**
 * Registra el token mientras haya sesión de agrónomo. El borrado ocurre en
 * `useLogout`, que lee el token guardado en el store antes de revocar la sesión.
 */
export function usePushNotifications() {
    const accessToken = useAuthStore((state) => state.accessToken);
    const role = useAuthStore((state) => state.user?.role);
    const setDeviceToken = useAuthStore((state) => state.setDeviceToken);

    useEffect(() => {
        if (!isNative) {
            return undefined;
        }

        configureNotificationHandler();
        return undefined;
    }, []);

    useEffect(() => {
        if (!accessToken || role !== 'agronomist') {
            return undefined;
        }

        let active = true;

        // Al montar (login o arranque con sesión guardada) se registra.
        registerForPushNotificationsAsync(accessToken)
            .then((token) => {
                if (active && token) {
                    setDeviceToken(token);
                }
            })
            .catch((error) => {
                console.warn(
                    '[push] No se pudo registrar el token:',
                    error?.message ?? error
                );
            });

        return () => {
            active = false;
        };
    }, [accessToken, role, setDeviceToken]);
}

/**
 * Entrega la consulta de una notificación tocada, incluida la que abrió la app
 * desde cero. Descartar la respuesta evita reabrirla en el siguiente montaje.
 *
 * @param {(consultationId: string) => void} onConsultation Consulta a abrir.
 * @returns {() => void} Cancelación de la suscripción.
 */
export function subscribeToNotificationTaps(onConsultation) {
    if (!isNative) {
        return () => {};
    }

    const handle = (response) => {
        const id =
            response?.notification?.request?.content?.data?.consultation_id;

        if (typeof id === 'string') {
            onConsultation(id);
        }

        Notifications.clearLastNotificationResponseAsync().catch(() => {});
    };

    // Arranque en frío: la app se abrió tocando una notificación.
    Notifications.getLastNotificationResponseAsync()
        .then((response) => {
            if (response) {
                handle(response);
            }
        })
        .catch(() => {});

    const subscription =
        Notifications.addNotificationResponseReceivedListener(handle);

    return () => subscription.remove();
}
