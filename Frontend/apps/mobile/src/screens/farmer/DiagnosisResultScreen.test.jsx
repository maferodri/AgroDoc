/**
 * Documento: pruebas del resultado del diagnóstico móvil.
 * Verifican que el cultivo se elija después de detectar, que se guarde con
 * `POST /diagnoses` y que el envío al agrónomo aparezca según la confianza.
 */
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '@agrodoc/ui';
import { light } from '@agrodoc/tokens';
import {
    useConsultationDetail,
    useConsultationMessages,
    useCreateConsultation,
    useCreateDiagnosis,
    useSendMessage,
} from '@agrodoc/features';
import DiagnosisResultScreen from './DiagnosisResultScreen';

jest.mock('@agrodoc/features', () => ({
    useCrops: () => ({
        data: [
            {
                id: '88888888-8888-4888-8888-888888888888',
                name: 'Lote Norte',
                growth_stage: 'Floración',
                status: 'active',
            },
            {
                id: '99999999-9999-4999-8999-999999999999',
                name: 'Lote Sur',
                growth_stage: null,
                status: 'active',
            },
        ],
        isLoading: false,
        isError: false,
        isSuccess: true,
    }),
    useCreateDiagnosis: jest.fn(),
    useCreateConsultation: jest.fn(),
    useConsultationDetail: jest.fn(),
    useConsultationMessages: jest.fn(),
    useSendMessage: jest.fn(),
    CONSULTATION_STATUS: {
        open: { label: 'En espera', variant: 'warning' },
        assigned: { label: 'En revisión', variant: 'warning' },
        answered: { label: 'Respondida', variant: 'active' },
        closed: { label: 'Resuelta', variant: 'healthy' },
        cancelled: { label: 'Cancelada', variant: 'inactive' },
    },
    diagnosisPercent: (confidence) => Math.round(confidence * 100),
    formatDiagnosisDate: () => '8 Dic 2026',
    getCropSubtitle: (crop) =>
        crop.growth_stage
            ? `Etapa: ${crop.growth_stage}`
            : `Estado: ${crop.status}`,
    humanizeLabel: (label) =>
        String(label).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
}));

const PHOTO = { uri: 'file:///tmp/cultivo.jpg' };
const IMAGE = { name: 'foto.jpg' };
const PREDICTION = {
    label: 'cafe_roya',
    confidence: 0.92,
    confidence_percent: 92,
};

const SAVED = {
    id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    user_id: '22222222-2222-4222-8222-222222222222',
    crop_id: '88888888-8888-4888-8888-888888888888',
    image_path: '/media/diagnoses/2026/12/foto.jpg',
    model_version: 'v1.0.0',
    predicted_label: 'cafe_roya',
    pest_common_name: 'Roya Del Café',
    confidence: 0.92,
    confidence_percent: 92,
    low_confidence: false,
    consultation_id: null,
    created_at: '2026-12-08T10:00:00.000Z',
    treatments: [],
    preventions: [],
};

const renderScreen = (prediction = PREDICTION) =>
    render(
        <ThemeProvider theme={light}>
            <DiagnosisResultScreen
                photo={PHOTO}
                image={IMAGE}
                prediction={prediction}
                onBack={jest.fn()}
                onCapture={jest.fn()}
                onNavigate={jest.fn()}
            />
        </ThemeProvider>
    );

describe('DiagnosisResultScreen', () => {
    beforeEach(() => {
        useCreateConsultation.mockReturnValue({
            mutate: jest.fn(),
            isPending: false,
            error: null,
        });
        useConsultationDetail.mockReturnValue({
            data: {
                status: 'assigned',
                model_label: 'cafe_roya',
                verified_label: null,
                model_was_correct: null,
            },
            isLoading: false,
        });
        useConsultationMessages.mockReturnValue({
            data: [],
            isLoading: false,
        });
        useSendMessage.mockReturnValue({
            mutate: jest.fn(),
            isPending: false,
            error: null,
        });
    });

    it('pide el cultivo después de detectar y guarda el diagnóstico', async () => {
        const mutate = jest.fn((input, { onSuccess }) => onSuccess(SAVED));
        useCreateDiagnosis.mockReturnValue({
            mutate,
            isPending: false,
            error: null,
        });

        await renderScreen();

        expect(screen.getByText('¿A qué cultivo pertenece?')).toBeTruthy();

        await fireEvent.press(
            screen.getByRole('button', { name: 'Elegir cultivo' })
        );
        expect(await screen.findByText('Lote Norte')).toBeTruthy();

        await fireEvent.press(
            screen.getByRole('button', { name: 'Lote Norte' })
        );
        await fireEvent.press(
            screen.getByRole('button', { name: 'Guardar diagnóstico' })
        );

        expect(mutate).toHaveBeenCalledWith(
            expect.objectContaining({
                cropId: '88888888-8888-4888-8888-888888888888',
                image: IMAGE,
            }),
            expect.any(Object)
        );
        expect(
            await screen.findByText('Diagnóstico guardado en tu historial.')
        ).toBeTruthy();
        expect(
            screen.getByRole('button', { name: 'Enviar a un agrónomo' })
        ).toBeTruthy();
    });

    it('avisa el envío automático cuando la confianza es baja', async () => {
        useCreateDiagnosis.mockReturnValue({
            mutate: (input, { onSuccess }) =>
                onSuccess({ ...SAVED, consultation_id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' }),
            isPending: false,
            error: null,
        });

        await renderScreen({
            ...PREDICTION,
            confidence: 0.3,
            confidence_percent: 30,
        });

        expect(
            screen.getByText(
                /Confianza baja: al guardar, el caso se enviará automáticamente/
            )
        ).toBeTruthy();

        await fireEvent.press(
            screen.getByRole('button', { name: 'Elegir cultivo' })
        );
        await fireEvent.press(
            await screen.findByRole('button', { name: 'Lote Norte' })
        );
        await fireEvent.press(
            screen.getByRole('button', { name: 'Guardar diagnóstico' })
        );

        expect(
            await screen.findByText('Seguimiento con el agrónomo')
        ).toBeTruthy();
        expect(screen.getByText('En revisión')).toBeTruthy();
        expect(
            screen.queryByRole('button', { name: 'Enviar a un agrónomo' })
        ).toBeNull();
    });
});
