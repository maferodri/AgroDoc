/**
 * Documento: pruebas de navegación móvil por rol.
 * Confirman que el administrador no tiene acceso móvil, que el agricultor
 * llega a su inicio y que la cámara se abre desde la barra inferior.
 */
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '@agrodoc/ui';
import { light } from '@agrodoc/tokens';
import { useAuth } from '@agrodoc/features';
import RootNavigator from './RootNavigator';

jest.mock('@agrodoc/features', () => ({
    useAuth: jest.fn(),
    useCrops: () => ({
        data: [
            {
                id: '88888888-8888-4888-8888-888888888888',
                name: 'Maíz Amarillo',
                growth_stage: 'Floración',
                status: 'active',
            },
        ],
        isLoading: false,
        isError: false,
        isSuccess: true,
    }),
    getCropSubtitle: (crop) =>
        crop.growth_stage
            ? `Etapa: ${crop.growth_stage}`
            : `Estado: ${crop.status}`,
    useCropTypes: () => ({ data: [], isLoading: false, isError: false }),
    useCreateCrop: () => ({
        mutate: jest.fn(),
        isPending: false,
        error: null,
    }),
    formatCoordinates: ({ latitude, longitude }) =>
        `${latitude}, ${longitude}`,
    formatPlantingDateInput: (text) => text,
    parsePlantingDate: () => null,
    usePredictImage: () => ({ mutate: jest.fn() }),
    useLoginForm: () => ({
        email: '',
        password: '',
        errors: {},
        error: '',
        loading: false,
        setEmail: jest.fn(),
        setPassword: jest.fn(),
        submit: jest.fn(),
    }),
    useRecoverPasswordForm: () => ({
        email: '',
        errors: {},
        message: '',
        error: '',
        loading: false,
        setEmail: jest.fn(),
        submit: jest.fn(),
    }),
    useConfirmPasswordResetForm: () => ({
        code: '',
        newPassword: '',
        confirmPassword: '',
        errors: {},
        error: '',
        loading: false,
        setCode: jest.fn(),
        setNewPassword: jest.fn(),
        setConfirmPassword: jest.fn(),
        reset: jest.fn(),
        submit: jest.fn(),
    }),
    LogoutButton: () => null,
}));

// Evita depender de los módulos nativos de notificaciones en las pruebas.
jest.mock('../notifications', () => ({
    usePushNotifications: () => {},
    subscribeToNotificationTaps: () => () => {},
}));

// Evita depender del GPS real en las pruebas.
jest.mock('../config/location', () => ({
    getCurrentCoordinates: async () => ({
        latitude: 14.0833,
        longitude: -86.5833,
    }),
}));

// Evita depender del módulo nativo de la cámara en las pruebas.
jest.mock('expo-camera', () => {
    const React = require('react');

    return {
        CameraView: React.forwardRef((props, ref) => {
            React.useImperativeHandle(ref, () => ({
                takePictureAsync: async () => ({
                    uri: 'file:///tmp/cultivo.jpg',
                }),
            }));

            return null;
        }),
        useCameraPermissions: () => [
            { granted: true, canAskAgain: true },
            jest.fn(),
        ],
    };
});

const renderNavigator = () =>
    render(
        <ThemeProvider theme={light}>
            <RootNavigator />
        </ThemeProvider>
    );

describe('RootNavigator', () => {
    it('bloquea el panel de administración en móvil', async () => {
        useAuth.mockReturnValue({
            isAuthenticated: true,
            role: 'admin',
        });

        await renderNavigator();

        expect(screen.getByText('¡Hola, Administrador!')).toBeTruthy();
        expect(
            screen.getByText(
                /Para administrar AgroDoc y sus usuarios ingresa con tus credenciales/
            )
        ).toBeTruthy();
        expect(screen.getByLabelText('Logotipo de AgroDoc')).toBeTruthy();
    });

    it('muestra el inicio del agricultor', async () => {
        useAuth.mockReturnValue({
            isAuthenticated: true,
            role: 'farmer',
        });

        await renderNavigator();

        expect(screen.getByText('Buenos Días')).toBeTruthy();
        expect(
            screen.getByRole('button', { name: 'Fotografía' })
        ).toBeTruthy();
    });

    it('abre la cámara desde la barra inferior y regresa al inicio', async () => {
        useAuth.mockReturnValue({
            isAuthenticated: true,
            role: 'farmer',
        });

        await renderNavigator();

        await fireEvent.press(
            screen.getByRole('button', { name: 'Fotografía' })
        );
        expect(screen.getByText('Captura')).toBeTruthy();

        await fireEvent.press(
            screen.getByRole('button', { name: 'Regresar' })
        );
        expect(screen.getByText('Buenos Días')).toBeTruthy();
    });

    it('abre cultivos desde la barra inferior y regresa al inicio', async () => {
        useAuth.mockReturnValue({
            isAuthenticated: true,
            role: 'farmer',
        });

        await renderNavigator();

        await fireEvent.press(
            screen.getByRole('tab', { name: 'Cultivos' })
        );
        expect(screen.getByText('Maíz Amarillo')).toBeTruthy();
        expect(
            screen.getByRole('button', { name: 'Nuevo cultivo' })
        ).toBeTruthy();

        await fireEvent.press(
            screen.getByRole('button', { name: 'Regresar' })
        );
        expect(screen.getByText('Buenos Días')).toBeTruthy();
    });

    it('abre el alta de cultivo desde el botón flotante', async () => {
        useAuth.mockReturnValue({
            isAuthenticated: true,
            role: 'farmer',
        });

        await renderNavigator();

        await fireEvent.press(
            screen.getByRole('tab', { name: 'Cultivos' })
        );
        await fireEvent.press(
            screen.getByRole('button', { name: 'Nuevo cultivo' })
        );

        expect(screen.getByText('Registrar Cultivo')).toBeTruthy();
        expect(
            screen.getByRole('button', { name: 'Guardar Cultivo' })
        ).toBeTruthy();
        expect(
            screen.getByRole('button', { name: 'Obtener Ubicación Actual' })
        ).toBeTruthy();
    });

    it('muestra la verificación de la imagen después de tomar la foto', async () => {
        useAuth.mockReturnValue({
            isAuthenticated: true,
            role: 'farmer',
        });

        await renderNavigator();

        await fireEvent.press(
            screen.getByRole('button', { name: 'Fotografía' })
        );
        await fireEvent.press(
            screen.getByRole('button', { name: 'Tomar foto' })
        );

        expect(await screen.findByText('Vista Previa')).toBeTruthy();
        expect(screen.getByText('Análisis')).toBeTruthy();
        expect(
            screen.getByRole('button', {
                name: 'Subir Desde Galería',
                disabled: true,
            })
        ).toBeTruthy();

        await fireEvent.press(
            screen.getByRole('button', { name: 'Regresar' })
        );
        expect(screen.getByText('Buenos Días')).toBeTruthy();
    });

    it('muestra el login cuando no hay sesión', async () => {
        useAuth.mockReturnValue({
            isAuthenticated: false,
            role: null,
        });

        await renderNavigator();

        expect(screen.getByText('Iniciar Sesión')).toBeTruthy();
    });

    it('abre la recuperación de contraseña desde el login', async () => {
        useAuth.mockReturnValue({
            isAuthenticated: false,
            role: null,
        });

        await renderNavigator();
        fireEvent.press(screen.getByText('¿Olvidaste tu contraseña?'));

        expect(await screen.findByText('Restablecer Contraseña')).toBeTruthy();
    });
});
