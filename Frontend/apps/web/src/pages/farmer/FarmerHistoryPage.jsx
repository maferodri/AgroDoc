/**
 * Documento: historial de diagnósticos del agricultor (web).
 * La web es de solo seguimiento: lista los diagnósticos guardados y muestra el
 * detalle con la foto, la confianza y los tratamientos. No existe cámara ni
 * captura en este portal.
 */
import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { useNavigate, useParams } from 'react-router-dom';
import {
    diagnosisPercent,
    formatDiagnosisDate,
    humanizeLabel,
    diagnosisImageUrl,
    useAuth,
    useConsultationDetail,
    useConsultationMessages,
    useCrops,
    useDiagnosis,
    useDiagnoses,
    useLogout,
    useSendMessage,
} from '@agrodoc/features';
import {
    Avatar,
    Badge,
    ConfidenceBar,
    ConfirmDialog,
    Divider,
    Icon,
    Text,
    useTheme,
} from '@agrodoc/ui';
import { FarmerConsultation } from '../../components/FarmerConsultation';
import { SidebarNav } from '../../components/SidebarNav';
import { ROUTES } from '../../router/routes';
import { getStyles } from './FarmerHistoryPage.styles';

/** Secciones del portal que aún no tienen pantalla. */
const DISABLED_KEYS = ['queries', 'payments', 'settings', 'premium'];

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
 * @param {() => void} onBack Vuelve al historial.
 */
function DiagnosisDetailView({ diagnosis, cropName, onBack }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const percent =
        diagnosis.confidence_percent ?? diagnosisPercent(diagnosis.confidence);
    const pestName =
        diagnosis.pest_common_name ||
        humanizeLabel(diagnosis.predicted_label);

    return (
        <View style={styles.detail}>
            <Pressable
                onPress={onBack}
                accessibilityRole="button"
                accessibilityLabel="Volver al historial"
                style={({ pressed }) => [
                    styles.backLink,
                    pressed && styles.pressed,
                ]}
            >
                <Icon
                    name="chevronLeft"
                    size={theme.typography.fontSize.lg}
                    color={theme.colors.primary}
                />
                <Text variant="body" color="primary">
                    Volver al historial
                </Text>
            </Pressable>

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
    const { user } = useAuth();
    const logout = useLogout();
    const [logoutOpen, setLogoutOpen] = useState(false);
    const cropsQuery = useCrops();
    const diagnosesQuery = useDiagnoses({ cropId });
    const detailQuery = useDiagnosis(id, { enabled: Boolean(id) });
    const crops = cropsQuery.data ?? [];
    const diagnoses = diagnosesQuery.data ?? [];
    const crop = crops.find((item) => item.id === cropId);

    // Ruta base: historial del cultivo o historial general.
    const historyPath = cropId
        ? `${ROUTES.farmerCrops}/${cropId}/historial`
        : ROUTES.farmerHistory;

    const cropName = (cropId) =>
        crops.find((crop) => crop.id === cropId)?.name ?? 'Cultivo';

    /** Vuelve al listado del historial o al detalle del cultivo. */
    const goBackFromHistory = () => {
        if (id) {
            navigate(historyPath);
            return;
        }

        if (cropId) {
            navigate(`${ROUTES.farmerCrops}/${cropId}`);
        }
    };

    const selected = id ? detailQuery.data : null;

    return (
        <View style={styles.screen}>
            <View style={styles.sidebar}>
                <SidebarNav
                    activeKey="history"
                    disabledKeys={DISABLED_KEYS}
                    onSelect={(key) => {
                        if (key === 'home') {
                            navigate(ROUTES.farmerLobby);
                        }

                        if (key === 'crops') {
                            navigate(ROUTES.farmerCrops);
                        }
                    }}
                    onLogout={() => setLogoutOpen(true)}
                />
            </View>

            <ScrollView
                style={styles.main}
                contentContainerStyle={styles.content}
            >
                <View style={styles.topBar}>
                    <View style={styles.crumbs}>
                        {id || cropId ? (
                            <Pressable
                                onPress={goBackFromHistory}
                                accessibilityRole="button"
                                accessibilityLabel="Regresar"
                                style={({ pressed }) => [
                                    styles.iconButton,
                                    pressed && styles.pressed,
                                ]}
                            >
                                <Icon
                                    name="chevronLeft"
                                    size={theme.typography.fontSize.xl}
                                    color={theme.colors.primary}
                                />
                            </Pressable>
                        ) : null}
                        <View>
                            <Text variant="label" color="notselected">
                                Portal Agricultor
                            </Text>
                            <Text variant="title" color="primary">
                                {id
                                    ? 'Detalle Del Diagnóstico'
                                    : cropId
                                      ? `Diagnósticos · ${crop?.name ?? 'Cultivo'}`
                                      : 'Historial'}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.account}>
                        <Pressable
                            disabled
                            accessibilityRole="button"
                            accessibilityLabel="Notificaciones"
                            accessibilityState={{ disabled: true }}
                            style={styles.iconButton}
                        >
                            <Icon
                                name="bell"
                                size={theme.typography.fontSize.lg}
                                color={theme.colors.notselected}
                            />
                        </Pressable>
                        <Avatar
                            name={user?.full_name}
                            size="sm"
                            variant="ring"
                            accessibilityLabel={`Avatar de ${user?.full_name ?? 'Agricultor'}`}
                        />
                    </View>
                </View>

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
                            onBack={() => navigate(historyPath)}
                        />
                    ) : null
                ) : (
                    <>
                        <Text variant="body" color="notselected">
                            {cropId
                                ? `Seguimiento de las plagas y enfermedades detectadas en ${crop?.name ?? 'este cultivo'}.`
                                : 'Revisa el seguimiento de las plagas y enfermedades detectadas en tus cultivos. Para tomar nuevas fotos usa la app móvil de AgroDoc.'}
                        </Text>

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
            </ScrollView>

            {/* Confirma el cierre de sesión antes de revocar la sesión. */}
            <ConfirmDialog
                visible={logoutOpen}
                title="Cerrar sesión"
                message="¿Seguro que quieres salir de tu cuenta?"
                confirmLabel="Cerrar sesión"
                destructive
                loading={logout.isPending}
                onConfirm={() =>
                    logout.mutate(undefined, {
                        onSettled: () => setLogoutOpen(false),
                    })
                }
                onCancel={() => setLogoutOpen(false)}
            />
        </View>
    );
}
