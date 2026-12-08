/**
 * Documento: pruebas del enlace notificación → consulta (móvil).
 * Verifican que un toque abre la consulta y que el arranque en frío la entrega
 * usando la última respuesta guardada.
 */
import * as Notifications from 'expo-notifications';
import { subscribeToNotificationTaps } from './index';

jest.mock('expo-notifications', () => {
    let listener = null;

    return {
        setNotificationHandler: jest.fn(),
        getLastNotificationResponseAsync: jest.fn(async () => null),
        addNotificationResponseReceivedListener: jest.fn((callback) => {
            listener = callback;
            return { remove: jest.fn() };
        }),
        clearLastNotificationResponseAsync: jest.fn(async () => {}),
        __getListener: () => listener,
    };
});

jest.mock('@agrodoc/features', () => ({
    registerDeviceToken: jest.fn(),
    useAuthStore: (selector) =>
        selector({
            accessToken: null,
            user: null,
            setDeviceToken: jest.fn(),
        }),
}));

const responseWith = (consultationId) => ({
    notification: {
        request: { content: { data: { consultation_id: consultationId } } },
    },
});

describe('subscribeToNotificationTaps', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('abre la consulta al tocar la notificación y limpia la respuesta', async () => {
        const onConsultation = jest.fn();
        const unsubscribe = subscribeToNotificationTaps(onConsultation);
        await Promise.resolve();

        Notifications.__getListener()(responseWith('consulta-123'));

        expect(onConsultation).toHaveBeenCalledWith('consulta-123');
        expect(
            Notifications.clearLastNotificationResponseAsync
        ).toHaveBeenCalled();

        unsubscribe();
    });

    it('abre la consulta cuando la app arrancó desde la notificación', async () => {
        Notifications.getLastNotificationResponseAsync.mockResolvedValueOnce(
            responseWith('consulta-fria')
        );

        const onConsultation = jest.fn();
        const unsubscribe = subscribeToNotificationTaps(onConsultation);
        await Promise.resolve();
        await Promise.resolve();

        expect(onConsultation).toHaveBeenCalledWith('consulta-fria');

        unsubscribe();
    });
});
