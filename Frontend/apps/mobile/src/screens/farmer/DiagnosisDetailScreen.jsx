/**
 * Documento: detalle de un diagnóstico del historial (móvil).
 * El historial devuelve una fila resumida; aquí se consulta el diagnóstico
 * completo (`GET /diagnoses/{id}`) para mostrar la foto, los tratamientos y las
 * prevenciones.
 */
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Text, useTheme } from '@agrodoc/ui';
import { diagnosisImageUrl, useDiagnosis } from '@agrodoc/features';
import { FadeView } from '../../components/FadeView/FadeView';
import { DiagnosisDetail } from '../../components/DiagnosisDetail';
import { FarmerConsultation } from '../../components/FarmerConsultation';
import { SendToAgronomist } from '../../components/SendToAgronomist';
import { TopBar } from '../../components/TopBar';
import { getStyles } from './DiagnosisDetailScreen.styles';

/**
 * @param {string} diagnosisId Id del diagnóstico elegido en el historial.
 * @param {() => void} onBack Vuelve al historial.
 */
export default function DiagnosisDetailScreen({ diagnosisId, onBack }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const diagnosisQuery = useDiagnosis(diagnosisId);
    const [consultationId, setConsultationId] = useState(null);
    const diagnosis = diagnosisQuery.data
        ? {
              ...diagnosisQuery.data,
              consultation_id:
                  consultationId ?? diagnosisQuery.data.consultation_id,
          }
        : null;

    return (
        <View style={styles.screen}>
            <TopBar
                title="Diagnóstico"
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
                    <Text variant="subtitle" color="primary">
                        Detalle Del Diagnóstico
                    </Text>

                    {diagnosisQuery.isLoading ? (
                        <Text color="notselected">Cargando diagnóstico…</Text>
                    ) : null}

                    {diagnosisQuery.isError ? (
                        <Text color="danger">
                            No se pudo cargar el diagnóstico.
                        </Text>
                    ) : null}

                    {diagnosis ? (
                        <DiagnosisDetail
                            diagnosis={diagnosis}
                            photo={{ uri: diagnosisImageUrl(diagnosis.image_path) }}
                            action={
                                diagnosis.consultation_id ? (
                                    <FarmerConsultation
                                        consultationId={diagnosis.consultation_id}
                                    />
                                ) : (
                                    <SendToAgronomist
                                        diagnosis={diagnosis}
                                        onSent={(consultation) =>
                                            setConsultationId(consultation.id)
                                        }
                                    />
                                )
                            }
                        />
                    ) : null}
                </ScrollView>
            </FadeView>
        </View>
    );
}
