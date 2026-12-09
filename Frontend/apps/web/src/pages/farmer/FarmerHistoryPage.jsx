/**
 * Documento: historial de diagnósticos del agricultor (web).
 * La web es de solo seguimiento: lista los diagnósticos guardados y muestra el
 * detalle con la foto, la confianza y los tratamientos. No existe cámara ni
 * captura en este portal. El marco (barra lateral y barra superior) lo aporta
 * `FarmerLayout`.
 */
import { useMemo } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useNavigate, useParams } from 'react-router-dom';
import {
    diagnosisPercent,
    formatDiagnosisDate,
    humanizeLabel,
    diagnosisImageUrl,
    useConsultationDetail,
    useConsultationMessages,
    useCrops,
    useDiagnosis,
    useDiagnoses,
    useSendMessage,
} from '@agrodoc/features';
import {
    Badge,
    ConfidenceBar,
    Divider,
    Text,
    useTheme,
} from '@agrodoc/ui';
import { FarmerConsultation } from '../../components/FarmerConsultation';
import { FarmerLayout } from '../../layouts/FarmerLayout';
import { ROUTES } from '../../router/routes';
import { getStyles } from './FarmerHistoryPage.styles';

/** Variante del badge según la prioridad del tratamiento. */
const PRIORITY_VARIANT = { alta: 'danger', media: 'warning', baja: 'active' };

/**
 * Bloque de tratamientos o prevenciones del detalle.
 *
 * @param {{title: string, items: object[]}} props Título y elementos.
 */
function TreatmentSection({ title, items }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);

    if (!items?.length) {
        return null;
    }

    return (
        <View style={styles.section}>
            <Text variant="label" color="text">
                {title}
            </Text>
            {items.map((item) => (
                <View key={`${item.title}-${item.priority}`} style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Text variant="body" color="text" style={styles.flex}>
                            {item.title}
                        </Text>
                        <Badge variant={PRIORITY_VARIANT[item.priority] ?? 'active'}>
                            {item.priority}
                        </Badge>
                    </View>
                    <Text variant="caption" color="notselected">
                        {item.recommendation}
                    </Text>
                    {item.dose ? (
                        <Text variant="caption" color="notselected">
                            {`Dosis: ${item.dose}`}
                        </Text>
                    ) : null}
                </View>
            ))}
        </View>
    );
}

/**
 * Seguimiento de la consulta conectado al backend: trae el estado, la
 * conversación y permite responder al agrónomo.
 */
function FarmerConsultationPanel({ consultationId }) {
    const detailQuery = useConsultationDetail({ id: consultationId });
    const messagesQuery = useConsultationMessages({ id: consultationId });
    const sendMessage = useSendMessage();

    if (detailQuery.isLoading || !detailQuery.data) {
        return (
            <Text color="notselected">
                Cargando seguimiento con el agrónomo…
            </Text>
        );
    }

    return (
        <FarmerConsultation
            consultation={detailQuery.data}
            messages={messagesQuery.data ?? []}
            loading={messagesQuery.isLoading}
            sending={sendMessage.isPending}
            error={sendMessage.error?.message}
            onSend={(body) =>
                sendMessage.mutate({ id: consultationId, body })
            }
        />
    );
}

/**
 * Detalle de un diagnóstico con su foto.
 *
 * @param {object} diagnosis Diagnóstico del contrato `Diagnosis`.
 * @param {(cropId?: string) => string} cropName Nombre del cultivo por id.
 */
function DiagnosisDetailView({ diagnosis, cropName }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const percent =
        diagnosis.confidence_percent ?? diagnosisPercent(diagnosis.confidence);
    const pestName =
        diagnosis.pest_common_name ||
        humanizeLabel(diagnosis.predicted_label);

    return (
        <View style={styles.detail}>
            <Text variant="title" color="primary">
                {pestName}
            </Text>
            <Text variant="body" color="notselected">
                {`${cropName(diagnosis.crop_id)} · ${formatDiagnosisDate(diagnosis.created_at)}`}
            </Text>

            <Image
                source={{ uri: diagnosisImageUrl(diagnosis.image_path) }}
                resizeMode="cover"
                accessibilityRole="image"
                accessibilityLabel="Foto del cultivo diagnosticado"
                style={styles.image}
            />

            <Badge variant={diagnosis.low_confidence ? 'danger' : 'healthy'}>
                {diagnosis.low_confidence
                    ? 'Confianza baja'
                    : 'Diagnóstico confiable'}
            </Badge>

            <ConfidenceBar
                value={percent}
                showHint={Boolean(diagnosis.low_confidence)}
            />

            {diagnosis.consultation_id ? (
                <FarmerConsultationPanel
                    consultationId={diagnosis.consultation_id}
                />
            ) : null}

            <Divider />

            <TreatmentSection
                title="Tratamientos sugeridos"
                items={diagnosis.treatments}
            />
            <TreatmentSection
                title="Prevención"
                items={diagnosis.preventions}
            />

            {!diagnosis.treatments?.length && !diagnosis.preventions?.length ? (
                <Text variant="caption" color="notselected">
                    Este diagnóstico no tiene tratamientos registrados.
                </Text>
            ) : null}
        </View>
    );
}

export default function FarmerHistoryPage() {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const navigate = useNavigate();
    const { id, cropId } = useParams();
    const cropsQuery = useCrops();
    const diagnosesQuery = useDiagnoses({ cropId });
    const detailQuery = useDiagnosis(id, { enabled: Boolean(id) });
    const crops = cropsQuery.data ?? [];
    const diagnoses = diagnosesQuery.data ?? [];
    const crop = crops.find((item) => item.id === cropId);

    // Ruta base del listado: historial del cultivo o historial general.
    const historyPath = cropId
        ? `${ROUTES.farmerCrops}/${cropId}/historial`
        : ROUTES.farmerHistory;

    const cropName = (cropId) =>
        crops.find((crop) => crop.id === cropId)?.name ?? 'Cultivo';

    /**
     * Regreso de la barra superior: del diagnóstico al listado de su historial,
     * del historial filtrado al detalle del cultivo y del general al inicio.
     */
    const goBack = () => {
        if (id) {
            navigate(historyPath);
            return;
        }

        if (cropId) {
            navigate(`${ROUTES.farmerCrops}/${cropId}`);
            return;
        }

        navigate(ROUTES.farmerLobby);
    };

    const selected = id ? detailQuery.data : null;

    return (
        <FarmerLayout activeKey="history" onBack={goBack}>
            {!id ? (
                <View style={styles.heading}>
                    <Text variant="title" color="primary">
                        {cropId
                            ? `Diagnósticos · ${crop?.name ?? 'Cultivo'}`
                            : 'Historial'}
                    </Text>
                    <Text variant="body" color="notselected">
                        {cropId
                            ? `Seguimiento de las plagas y enfermedades detectadas en ${crop?.name ?? 'este cultivo'}.`
                            : 'Revisa el seguimiento de las plagas y enfermedades detectadas en tus cultivos. Para tomar nuevas fotos usa la app móvil de AgroDoc.'}
                    </Text>
                </View>
            ) : null}

            {id ? (
                detailQuery.isLoading ? (
                    <Text color="notselected">Cargando diagnóstico…</Text>
                ) : detailQuery.isError ? (
                    <Text color="danger">
                        No se pudo cargar el diagnóstico.
                    </Text>
                ) : selected ? (
                    <DiagnosisDetailView
                        diagnosis={selected}
                        cropName={cropName}
                    />
                ) : null
            ) : (
                <>
                    {diagnosesQuery.isLoading ? (
                        <Text color="notselected">
                            Cargando diagnósticos…
                        </Text>
                    ) : null}

                    {diagnosesQuery.isError ? (
                        <Text color="danger">
                            No se pudo cargar el historial de diagnósticos.
                        </Text>
                    ) : null}

                    {diagnosesQuery.isSuccess && diagnoses.length === 0 ? (
                        <Text color="notselected">
                            {cropId
                                ? 'Este cultivo aún no tiene diagnósticos registrados.'
                                : 'Aún no hay diagnósticos registrados.'}
                        </Text>
                    ) : null}

                    <View style={styles.list} testID="diagnoses-list">
                        {diagnoses.map((diagnosis) => {
                            const pestName =
                                diagnosis.pest_common_name ||
                                'Diagnóstico';

                            return (
                                <Pressable
                                    key={diagnosis.id}
                                    onPress={() =>
                                        navigate(
                                            `${historyPath}/${diagnosis.id}`
                                        )
                                    }
                                    accessibilityRole="button"
                                    accessibilityLabel={`Ver diagnóstico de ${pestName}`}
                                    style={({ pressed }) => [
                                        styles.card,
                                        pressed && styles.pressed,
                                    ]}
                                >
                                    <View style={styles.cardHeader}>
                                        <Text
                                            variant="subtitle"
                                            color="primary"
                                            style={styles.flex}
                                        >
                                            {pestName}
                                        </Text>
                                        <Text
                                            variant="caption"
                                            color="notselected"
                                        >
                                            {formatDiagnosisDate(
                                                diagnosis.created_at
                                            )}
                                        </Text>
                                    </View>
                                    <Text
                                        variant="caption"
                                        color="notselected"
                                    >
                                        {cropName(diagnosis.crop_id)}
                                    </Text>
                                    <ConfidenceBar
                                        value={
                                            diagnosis.confidence_percent
                                        }
                                        label="Confianza"
                                        showHint={false}
                                    />
                                </Pressable>
                            );
                        })}
                    </View>
                </>
            )}
        </FarmerLayout>
    );
}
