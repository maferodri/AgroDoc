/**
 * Documento: historial de consultas del agrónomo (solo web).
 * Tabla con fecha, cultivo, diagnóstico dado y estado, paginada en cliente.
 * Presentacional: recibe las consultas ya filtradas.
 */
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Badge, ListNavigator, Text, useTheme } from '@agrodoc/ui';
import { humanizeLabel } from '@agrodoc/features';
import { getStyles } from './ConsultationsHistory.styles';

/** Etiqueta y color del badge para cada estado del contrato. */
const STATUS_BADGES = {
    answered: { label: 'RESPONDIDA', variant: 'warning' },
    closed: { label: 'RESUELTA', variant: 'active' },
    cancelled: { label: 'CANCELADA', variant: 'inactive' },
};

/** Formatea la fecha como "15 Ene 2026". */
function formatDate(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return '—';
    }

    return date.toLocaleDateString('es-HN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

/**
 * @param {object[]} consultations Consultas ya ordenadas (más reciente primero).
 * @param {number} [pageSize] Filas por página.
 * @param {(id: string) => void} [onSelect] Abre una consulta del historial.
 */
export function ConsultationsHistory({ consultations = [], pageSize = 10, onSelect }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const [page, setPage] = useState(1);

    const totalPages = Math.max(1, Math.ceil(consultations.length / pageSize));
    const currentPage = Math.min(Math.max(page, 1), totalPages);
    const start = (currentPage - 1) * pageSize;
    const visible = consultations.slice(start, start + pageSize);

    return (
        <>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.scroll}
                contentContainerStyle={styles.scrollContent}
            >
                <View testID="consultations-history" style={styles.container}>
                    <View style={styles.headerRow}>
                        <View style={styles.date}>
                            <Text style={styles.headerLabel}>FECHA</Text>
                        </View>
                        <View style={styles.crop}>
                            <Text style={styles.headerLabel}>CULTIVO</Text>
                        </View>
                        <View style={styles.diagnosis}>
                            <Text style={styles.headerLabel}>DIAGNÓSTICO DADO</Text>
                        </View>
                        <View style={styles.status}>
                            <Text style={styles.headerLabel}>ESTADO</Text>
                        </View>
                    </View>

                    {consultations.length === 0 ? (
                        <View style={styles.emptyRow}>
                            <Text color="notselected">
                                Todavía no hay consultas resueltas.
                            </Text>
                        </View>
                    ) : (
                        visible.map((consultation) => {
                            const status = STATUS_BADGES[consultation.status] ?? {
                                label: consultation.status.toUpperCase(),
                                variant: 'inactive',
                            };

                            return (
                                <View
                                    key={consultation.id}
                                    testID={`history-row-${consultation.id}`}
                                    style={styles.row}
                                >
                                    <View style={[styles.cell, styles.date]}>
                                        <Text style={styles.cellText}>
                                            {formatDate(consultation.created_at)}
                                        </Text>
                                    </View>
                                    <View style={[styles.cell, styles.crop]}>
                                        <Text style={styles.cellText} numberOfLines={2}>
                                            {consultation.crop
                                                ? `${consultation.crop.crop_type} · ${consultation.crop.lot}`
                                                : 'Sin cultivo'}
                                        </Text>
                                    </View>
                                    <View style={[styles.cell, styles.diagnosis]}>
                                        <Text
                                            style={styles.link}
                                            onPress={() => onSelect?.(consultation.id)}
                                            accessibilityRole="button"
                                        >
                                            {humanizeLabel(
                                                consultation.verified_label ??
                                                    consultation.model_label
                                            )}
                                        </Text>
                                    </View>
                                    <View style={[styles.cell, styles.status]}>
                                        <Badge variant={status.variant}>
                                            {status.label}
                                        </Badge>
                                    </View>
                                </View>
                            );
                        })
                    )}
                </View>
            </ScrollView>

            {consultations.length > pageSize ? (
                <ListNavigator
                    page={currentPage}
                    totalPages={totalPages}
                    onChange={setPage}
                />
            ) : null}
        </>
    );
}
