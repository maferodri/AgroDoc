/**
 * Documento: historial de consultas del agrónomo (móvil).
 * Muestra los casos cerrados, del más reciente al más antiguo, y permite abrir
 * el detalle para revisar lo respondido.
 */
import { useMemo } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { humanizeLabel, useConsultations } from '@agrodoc/features';
import { Badge, Text, useTheme } from '@agrodoc/ui';
import { FadeView } from '../../components/FadeView/FadeView';
import { getStyles } from './agronomistStyles';
import { formatDate } from './agronomistUtils';

const STATUS_BADGES = {
    answered: { label: 'RESPONDIDA', variant: 'warning' },
    closed: { label: 'RESUELTA', variant: 'active' },
    cancelled: { label: 'CANCELADA', variant: 'inactive' },
};

/**
 * @param {(id: string) => void} onSelect Abre una consulta del historial.
 */
export default function HistoryScreen({ onSelect }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const query = useConsultations({ status: 'closed', sort: 'oldest' });
    const history = [...(query.data ?? [])].reverse();

    return (
        <FadeView>
            <ScrollView contentContainerStyle={styles.content}>
                {query.isLoading ? (
                    <Text color="notselected">Cargando historial…</Text>
                ) : null}

                {query.isError ? (
                    <Text color="danger">No se pudo cargar el historial.</Text>
                ) : null}

                {!query.isLoading && !query.isError && history.length === 0 ? (
                    <Text color="notselected">
                        Todavía no hay consultas resueltas.
                    </Text>
                ) : null}

                {history.map((consultation) => {
                    const status = STATUS_BADGES[consultation.status] ?? {
                        label: consultation.status.toUpperCase(),
                        variant: 'inactive',
                    };

                    return (
                        <Pressable
                            key={consultation.id}
                            accessibilityRole="button"
                            accessibilityLabel={`Ver consulta ${humanizeLabel(
                                consultation.verified_label ??
                                    consultation.model_label
                            )}`}
                            onPress={() => onSelect(consultation.id)}
                            style={styles.card}
                        >
                            <View style={styles.cardBody}>
                                <Text variant="caption" color="notselected">
                                    {formatDate(consultation.created_at)}
                                </Text>
                                <Text variant="subtitle" numberOfLines={2}>
                                    {humanizeLabel(
                                        consultation.verified_label ??
                                            consultation.model_label
                                    )}
                                </Text>
                                <Text variant="caption" color="notselected">
                                    {consultation.crop
                                        ? `${consultation.crop.crop_type} · ${consultation.crop.lot}`
                                        : 'Sin cultivo'}
                                </Text>
                                <View style={styles.badgeRow}>
                                    <Badge variant={status.variant}>
                                        {status.label}
                                    </Badge>
                                </View>
                            </View>
                        </Pressable>
                    );
                })}
            </ScrollView>
        </FadeView>
    );
}
