/**
 * Documento: acción para escalar manualmente un diagnóstico a un agrónomo.
 * La confianza alta no se envía sola; el agricultor puede pedir revisión con
 * `POST /consultations`. Si el diagnóstico ya tiene consulta no se muestra.
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import { useCreateConsultation } from '@agrodoc/features';
import { Button, Text, useTheme } from '@agrodoc/ui';
import { getStyles } from './SendToAgronomist.styles';

/**
 * @param {{id: string, consultation_id?: string|null}} diagnosis Diagnóstico.
 * @param {(consultation: object) => void} [onSent] Recibe la consulta creada.
 */
export function SendToAgronomist({ diagnosis, onSent }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const createConsultation = useCreateConsultation();

    if (diagnosis.consultation_id) {
        return null;
    }

    return (
        <View style={styles.container}>
            <Button
                title="Enviar a un agrónomo"
                variant="outline"
                fullWidth
                loading={createConsultation.isPending}
                onPress={() =>
                    createConsultation.mutate(
                        { diagnosisId: diagnosis.id },
                        { onSuccess: (consultation) => onSent?.(consultation) }
                    )
                }
            />
            <Text variant="caption" color="notselected">
                Un agrónomo revisará tu caso y te responderá en Consultas.
            </Text>
            {createConsultation.error ? (
                <Text variant="caption" color="danger">
                    {createConsultation.error.message}
                </Text>
            ) : null}
        </View>
    );
}
