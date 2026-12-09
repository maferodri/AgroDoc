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
    getCropType: (crop, cropTypes = []) =>
        cropTypes.find((type) => type.id === crop.crop_type_id) ?? null,
    useCropTypes: () => ({ data: [], isLoading: false, isError: false }),
    useCreateCrop: () => ({
        mutate: jest.fn(),
        isPending: false,
        error: null,
    }),
    useUpdateCrop: () => ({
        mutate: jest.fn(),
        isPending: false,
        error: null,
    }),
    useDeleteCrop: () => ({
        mutate: jest.fn(),
        isPending: false,
        error: null,
    }),
    updateCropSchema: {
        safeParse: (value) => ({ success: true, data: value }),
    },
    CROP_STATUS_LABELS: {
        active: 'Activo',
        harvested: 'Cosechado',
        discarded: 'Descartado',
    },
    formatCoordinates: ({ latitude, longitude }) =>
        `${latitude}, ${longitude}`,
    formatCropDate: () => '10 Ene 2026',
    formatPlantingDateInput: (text) => text,
    parsePlantingDate: () => null,
    usePredictImage: () => ({ mutate: jest.fn() }),
    useCreateConsultation: () => ({
        mutate: jest.fn(),
        isPending: false,
        error: null,
    }),
    useCreateDiagnosis: () => ({
        mutate: jest.fn(),
        isPending: false,
        error: null,
    }),
    useDiagnoses: () => ({
        data: [
            {
                id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
                crop_id: '88888888-8888-4888-8888-888888888888',
                pest_common_name: 'Roya Del Café',
                confidence_percent: 87,
                image_url: '/media/diagnoses/2026/01/cafe.jpg',
                created_at: '2026-01-15T10:00:00.000Z',
            },
        ],
        isLoading: false,
        isError: false,
        isSuccess: true,
    }),
    useDiagnosis: () => ({
        data: null,
        isLoading: false,
        isError: false,
    }),
    diagnosisImageUrl: (path) => path,
    diagnosisPercent: (confidence) => Math.round(confidence * 100),
    formatDiagnosisDate: () => '15 Ene 2026',
    humanizeLabel: (label) => label,
    useConsultations: () => ({
        data: [
            {
                id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
                requester_id: '33333333-3333-4333-8333-333333333333',
                agronomist_id: '44444444-4444-4444-8444-444444444444',
                status: 'answered',
                image_url: '/media/diagnoses/2026/01/cafe.jpg',
                model_label: 'coffee_leaf_rust',
                model_confidence: 0.87,
                confidence_percent: 87,
                created_at: '2026-01-15T11:00:00.000Z',
            },
        ],
        isLoading: false,
        isError: false,
        isSuccess: true,
    }),
    CONSULTATION_STATUS: {
        open: { label: 'En espera', variant: 'warning' },
        assigned: { label: 'En revisión', variant: 'warning' },
        answered: { label: 'Respondida', variant: 'active' },
        closed: { label: 'Resuelta', variant: 'healthy' },
        cancelled: { label: 'Cancelada', variant: 'inactive' },
    },
    useCurrentUser: () => ({ isError: false }),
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
            screen.getByRole('button', { name: 'Ir a Mis Cultivos' })
        ).toBeTruthy();
        expect(
            screen.getByRole('button', {
                name: 'Historial de diagnósticos',
            })
        ).toBeTruthy();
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

    it('navega entre Historial, Ajustes e Inicio desde la barra inferior', async () => {
        useAuth.mockReturnValue({
            isAuthenticated: true,
            role: 'farmer',
            user: { full_name: 'María Agricultora', role: 'farmer' },
        });

        await renderNavigator();

        await fireEvent.press(
            screen.getByRole('tab', { name: 'Historial' })
        );
        expect(await screen.findByText('Diagnósticos')).toBeTruthy();

        await fireEvent.press(screen.getByRole('tab', { name: 'Ajustes' }));
        expect(await screen.findByText('Cuenta')).toBeTruthy();

        await fireEvent.press(screen.getByRole('tab', { name: 'Inicio' }));
        expect(await screen.findByText('Buenos Días')).toBeTruthy();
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

        expect(await screen.findByText('Vista previa')).toBeTruthy();
        expect(
            screen.getByRole('button', { name: 'Usar foto' })
        ).toBeTruthy();
        expect(
            screen.getByRole('button', { name: 'Repetir' })
        ).toBeTruthy();
        // En nativo la galería no está disponible.
        expect(
            screen.queryByRole('button', { name: 'Subir desde galería' })
        ).toBeNull();

        await fireEvent.press(
            screen.getByRole('button', { name: 'Regresar' })
        );
        expect(screen.getByText('Buenos Días')).toBeTruthy();
    });

    it('abre el historial de diagnósticos desde el inicio', async () => {
        useAuth.mockReturnValue({
            isAuthenticated: true,
            role: 'farmer',
        });

        await renderNavigator();

        await fireEvent.press(
            screen.getByRole('button', {
                name: 'Historial de diagnósticos',
            })
        );

        expect(await screen.findByText('Diagnósticos')).toBeTruthy();
        expect(screen.getByText('Roya Del Café')).toBeTruthy();
        expect(screen.getByText('Maíz Amarillo')).toBeTruthy();
        expect(screen.getByText('Respondida')).toBeTruthy();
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
