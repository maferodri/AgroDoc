/**
 * Documento: pruebas del panel móvil del agrónomo.
 * Confirman que la barra inferior cambia entre consultas e historial y que el
 * perfil se abre y se cierra desde la barra superior.
 */
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '@agrodoc/ui';
import { light } from '@agrodoc/tokens';
import AgronomistNavigator from './AgronomistNavigator';

const mockProfile = {
    id: '33333333-3333-4333-8333-333333333333',
    email: 'agronomo@agrodoc.com',
    full_name: 'Carlos Agrónomo',
    role: 'agronomist',
    profile: {
        user_id: '33333333-3333-4333-8333-333333333333',
        specialty: 'Fitopatología',
        license_number: 'AGR-1234',
        is_available: true,
    },
};

jest.mock('@agrodoc/features', () => ({
    useAuth: () => ({ user: mockProfile }),
    useLogout: () => ({ mutate: jest.fn(), isPending: false }),
    useConsultations: () => ({ data: [], isLoading: false, isError: false }),
    pendingConsultations: (rows) => rows,
    byOldest: (rows) => rows,
    byUrgency: (rows) => rows,
    humanizeLabel: (label) => label,
    confidenceLevel: () => 'high',
    confidencePercent: () => '93%',
    useAgronomistProfile: () => ({
        data: mockProfile,
        isLoading: false,
        isError: false,
    }),
    useUpdateAgronomistProfile: () => ({
        mutate: jest.fn(),
        isPending: false,
        error: null,
    }),
}));

// Evita depender de los módulos nativos de notificaciones en las pruebas.
jest.mock('../../notifications', () => ({
    usePushNotifications: () => {},
    subscribeToNotificationTaps: () => () => {},
}));

const renderNavigator = () =>
    render(
        <ThemeProvider theme={light}>
            <AgronomistNavigator />
        </ThemeProvider>
    );

describe('AgronomistNavigator', () => {
    it('cambia entre consultas e historial desde la barra inferior', async () => {
        await renderNavigator();

        expect(screen.getByText('No hay consultas pendientes.')).toBeTruthy();

        await fireEvent.press(
            screen.getByRole('tab', { name: 'Historial' })
        );

        expect(
            screen.getByText('Todavía no hay consultas resueltas.')
        ).toBeTruthy();
    });

    it('abre el perfil desde la barra superior y vuelve a la sección anterior', async () => {
        await renderNavigator();

        await fireEvent.press(screen.getByRole('tab', { name: 'Historial' }));

        await fireEvent.press(
            screen.getByRole('button', { name: 'Mi perfil' })
        );

        expect(screen.getByLabelText('Especialidad').props.value).toBe(
            'Fitopatología'
        );
        expect(screen.getByLabelText('Licencia').props.value).toBe('AGR-1234');

        await fireEvent.press(screen.getByRole('button', { name: 'Regresar' }));

        expect(
            screen.getByText('Todavía no hay consultas resueltas.')
        ).toBeTruthy();
    });
});
