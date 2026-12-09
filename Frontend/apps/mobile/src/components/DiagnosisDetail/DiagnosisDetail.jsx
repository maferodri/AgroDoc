/**
 * Documento: detalle completo de un diagnóstico (móvil).
 * Reúne la foto con el patógeno y la confianza, la fecha, el aviso de caso
 * escalado y los tratamientos/prevenciones que devuelve `/diagnoses`. Se usa
 * tanto al terminar un análisis como al abrir una entrada del historial.
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import {
    Badge,
    Callout,
    ConfidenceBar,
    Divider,
    Text,
    useTheme,
} from '@agrodoc/ui';
import {
    diagnosisPercent,
    formatDiagnosisDate,
    humanizeLabel,
} from '@agrodoc/features';
import { DiagnosisInfo } from '../DiagnosisInfo';
import { getStyles } from './DiagnosisDetail.styles';

/** Variante del badge según la prioridad del tratamiento. */
const PRIORITY_VARIANT = { alta: 'danger', media: 'warning', baja: 'active' };

/**
 * Lista de tratamientos o prevenciones con su prioridad y dosis.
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
 * @param {object} diagnosis Diagnóstico del contrato `Diagnosis`.
 * @param {object} photo Fuente de la foto (`{ uri }` o `require`).
 * @param {React.ReactNode} [action] Acción al pie (p. ej. enviar al agrónomo).
 */
export function DiagnosisDetail({ diagnosis, photo, action, style, ...rest }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const percent =
        diagnosis.confidence_percent ?? diagnosisPercent(diagnosis.confidence);
    const lowConfidence = Boolean(diagnosis.low_confidence);
    const pestName =
        diagnosis.pest_common_name ||
        humanizeLabel(diagnosis.predicted_label);

    return (
        <View {...rest} style={[styles.container, style]}>
            <View style={styles.photo}>
                <DiagnosisInfo
                    photo={photo}
                    pestName={pestName}
                    confidence={percent}
                />
            </View>

            <Badge variant={lowConfidence ? 'danger' : 'healthy'}>
                {lowConfidence
                    ? 'Confianza baja'
                    : 'Diagnóstico confiable'}
            </Badge>

            <ConfidenceBar value={percent} showHint={lowConfidence} />

            <Text variant="caption" color="notselected">
                {`Diagnosticado el ${formatDiagnosisDate(diagnosis.created_at)}`}
            </Text>

            {diagnosis.consultation_id ? (
                <Callout message="Un agrónomo revisará este caso y te responderá en la sección de consultas." />
            ) : (
                action ?? null
            )}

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
