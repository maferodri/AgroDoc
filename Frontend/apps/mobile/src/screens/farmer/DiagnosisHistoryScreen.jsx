/**
 * Documento: historial de diagnósticos (móvil).
 * Lista los diagnósticos guardados del agricultor, opcionalmente filtrados por
 * cultivo. Cada fila muestra la fecha, la plaga/enfermedad y la confianza; al
 * tocarla se abre el detalle completo con la foto.
 */
import { useMemo } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import {
    ConfidenceBar,
    Text,
    useTheme,
} from '@agrodoc/ui';
import {
    formatDiagnosisDate,
    useCrops,
    useDiagnoses,
} from '@agrodoc/features';
import { FadeView } from '../../components/FadeView/FadeView';
import { BottomNav } from '../../components/BottomNav';
import { TopBar } from '../../components/TopBar';
import { getStyles } from './DiagnosisHistoryScreen.styles';

/**
 * @param {object} [crop] Cultivo por el que se filtra (null = todos).
 * @param {() => void} onBack Vuelve a la pantalla anterior.
 * @param {(diagnosis: object) => void} onOpenDiagnosis Abre el detalle.
 * @param {() => void} [onCapture] Abre la cámara.
 * @param {(key: string) => void} [onNavigate] Cambia de sección.
 */
export default function DiagnosisHistoryScreen({
    crop,
    onBack,
    onOpenDiagnosis,
    onCapture,
    onNavigate,
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const cropsQuery = useCrops();
    const diagnosesQuery = useDiagnoses({ cropId: crop?.id });
    const diagnoses = diagnosesQuery.data ?? [];
    const crops = cropsQuery.data ?? [];

    const cropName = (cropId) =>
        crops.find((item) => item.id === cropId)?.name ?? 'Cultivo';

    return (
        <View style={styles.screen}>
            <TopBar
                title="Historial"
                leftAction={{
                    icon: 'chevronLeft',
                    label: 'Regresar',
                    onPress: onBack,
                }}
                rightActions={[
                    {
                        icon: 'bell',
                        label: 'Notificaciones',
                        disabled: true,
                    },
                ]}
            />

            <FadeView>
                <ScrollView contentContainerStyle={styles.content}>
                    <View style={styles.heading}>
                        <Text variant="title" color="primary">
                            {crop ? `Diagnósticos · ${crop.name}` : 'Diagnósticos'}
                        </Text>
                        <Text variant="body" color="notselected">
                            Revisa el seguimiento de las plagas y enfermedades
                            detectadas en tus cultivos.
                        </Text>
                    </View>

                    {diagnosesQuery.isLoading ? (
                        <Text color="notselected">Cargando diagnósticos…</Text>
                    ) : null}

                    {diagnosesQuery.isError ? (
                        <Text color="danger">
                            No se pudo cargar el historial de diagnósticos.
                        </Text>
                    ) : null}

                    {diagnosesQuery.isSuccess && diagnoses.length === 0 ? (
                        <Text color="notselected">
                            Aún no hay diagnósticos registrados. Toma una foto desde
                            la cámara para crear el primero.
                        </Text>
                    ) : null}

                    {diagnoses.map((diagnosis) => {
                        const pestName =
                            diagnosis.pest_common_name || 'Diagnóstico';

                        return (
                            <Pressable
                                key={diagnosis.id}
                                onPress={() => onOpenDiagnosis?.(diagnosis)}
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
                                        style={styles.cardTitle}
                                    >
                                        {pestName}
                                    </Text>
                                    <Text variant="caption" color="notselected">
                                        {formatDiagnosisDate(diagnosis.created_at)}
                                    </Text>
                                </View>

                                {!crop ? (
                                    <Text variant="caption" color="notselected">
                                        {cropName(diagnosis.crop_id)}
                                    </Text>
                                ) : null}

                                <ConfidenceBar
                                    value={diagnosis.confidence_percent}
                                    label="Confianza"
                                    showHint={false}
                                />
                            </Pressable>
                        );
                    })}
                </ScrollView>
            </FadeView>

            <BottomNav
                activeKey="history"
                onSelect={onNavigate}
                onCapture={onCapture}
            />
        </View>
    );
}
