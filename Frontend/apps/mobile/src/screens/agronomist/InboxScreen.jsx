/**
 * Documento: bandeja de consultas del agrónomo (móvil).
 * Lista las consultas pendientes con foto, diagnóstico y confianza; permite
 * ordenarlas por antigüedad o urgencia y abrir el detalle.
 */
import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import {
    byOldest,
    byUrgency,
    confidenceLevel,
    confidencePercent,
    humanizeLabel,
    pendingConsultations,
    useConsultations,
} from '@agrodoc/features';
import { Badge, Text, useTheme } from '@agrodoc/ui';
import { FadeView } from '../../components/FadeView/FadeView';
import { getStyles } from './agronomistStyles';
import { consultationImageUri } from './agronomistUtils';

const LEVEL_VARIANT = { low: 'danger', medium: 'warning', high: 'healthy' };
const LEVEL_LABEL = { low: 'Urgente', medium: 'Media', high: 'Alta' };
const SORTS = [
    ['oldest', 'Más antigua'],
    ['urgency', 'Urgencia'],
];

/**
 * @param {(id: string) => void} onSelect Abre una consulta.
 */
export default function InboxScreen({ onSelect }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const [sort, setSort] = useState('oldest');
    const query = useConsultations({ sort });

    const order = sort === 'urgency' ? byUrgency : byOldest;
    const consultations = order(pendingConsultations(query.data ?? []));

    return (
        <FadeView>
            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.sorts}>
                    {SORTS.map(([value, label]) => {
                        const active = sort === value;

                        return (
                            <Pressable
                                key={value}
                                accessibilityRole="radio"
                                accessibilityState={{ selected: active }}
                                onPress={() => setSort(value)}
                                style={[
                                    styles.sortChip,
                                    active && styles.sortChipActive,
                                ]}
                            >
                                <Text
                                    variant="caption"
                                    color={active ? 'textOnPrimary' : 'text'}
                                >
                                    {label}
                                </Text>
                            </Pressable>
                        );
                    })}
                </View>

                {query.isLoading ? (
                    <Text color="notselected">Cargando consultas…</Text>
                ) : null}

                {query.isError ? (
                    <Text color="danger">
                        No se pudieron cargar las consultas.
                    </Text>
                ) : null}

                {!query.isLoading && !query.isError && consultations.length === 0 ? (
                    <Text color="notselected">No hay consultas pendientes.</Text>
                ) : null}

                {consultations.map((consultation) => {
                    const level = confidenceLevel(consultation.model_confidence);
                    const percent =
                        consultation.confidence_percent ??
                        Number(consultation.model_confidence) * 100;
                    const cropLabel = consultation.crop
                        ? `${consultation.crop.crop_type} · ${consultation.crop.lot}`
                        : null;

                    return (
                        <Pressable
                            key={consultation.id}
                            accessibilityRole="button"
                            accessibilityLabel={`Consulta ${humanizeLabel(consultation.model_label)}`}
                            onPress={() => onSelect(consultation.id)}
                            style={styles.card}
                        >
                            <Image
                                source={{
                                    uri: consultationImageUri(
                                        consultation.image_url ??
                                            consultation.image_path
                                    ),
                                }}
                                style={styles.image}
                                resizeMode="cover"
                                accessibilityLabel="Foto del cultivo"
                            />

                            <View style={styles.cardBody}>
                                {consultation.requester_name ? (
                                    <Text variant="caption" color="notselected">
                                        {consultation.requester_name}
                                    </Text>
                                ) : null}
                                <Text variant="subtitle" numberOfLines={2}>
                                    {humanizeLabel(consultation.model_label)}
                                </Text>
                                {cropLabel ? (
                                    <Text variant="caption" color="notselected">
                                        {cropLabel}
                                    </Text>
                                ) : null}
                                <Text variant="caption" color="notselected">
                                    Confianza {confidencePercent(percent / 100)}
                                </Text>
                                <View style={styles.badgeRow}>
                                    <Badge variant={LEVEL_VARIANT[level]}>
                                        {LEVEL_LABEL[level]}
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
