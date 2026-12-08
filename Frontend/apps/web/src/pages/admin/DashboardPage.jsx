/**
 * Documento: dashboard del administrador (web).
 * Resume diagnósticos, confianza, consultas y precisión del modelo a partir
 * de `GET /admin/metrics` (mockeado mientras el backend lo implementa).
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import { useAdminMetrics } from '@agrodoc/features';
import { Button, Icon, Text, useTheme } from '@agrodoc/ui';
import {
    ConsultationsStatusChart,
    DiagnosesTrendChart,
} from '../../components/AdminCharts/AdminCharts';
import { exportMetricsCsv } from '../../utils/metricsCsv';
import { getStyles } from './DashboardPage.styles';

/** Convierte una proporción 0–1 en porcentaje; `null` se muestra como "—". */
function formatPercent(value) {
    return value == null ? '—' : `${Math.round(value * 100)}%`;
}

/** Tarjeta de métrica simple. */
function Kpi({ label, value }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);

    return (
        <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>{label}</Text>
            <Text style={styles.kpiValue}>{value}</Text>
        </View>
    );
}

export default function DashboardPage() {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const metricsQuery = useAdminMetrics();
    const metrics = metricsQuery.data;

    const totalDiagnoses =
        metrics?.diagnoses_by_day.reduce((sum, row) => sum + row.count, 0) ??
        0;
    const activeConsultations =
        metrics?.consultations_by_status
            .filter((row) => row.status === 'open' || row.status === 'assigned')
            .reduce((sum, row) => sum + row.count, 0) ?? 0;

    return (
        <>
            {metrics ? (
                <View style={styles.header}>
                    <View style={styles.intro}>
                        <Text variant="title">Panel de control</Text>
                        <Text variant="body" color="notselected">
                            Estado general de diagnósticos y consultas.
                        </Text>
                    </View>

                    <Button
                        title="Exportar métricas"
                        variant="secondary"
                        style={styles.exportButton}
                        labelStyle={styles.exportLabel}
                        icon={
                            <Icon
                                name="download"
                                size={theme.typography.fontSize.base}
                                color={theme.colors.special}
                            />
                        }
                        onPress={() => exportMetricsCsv(metrics)}
                    />
                </View>
            ) : (
                <View style={styles.header}>
                    <Text variant="title">Panel de control</Text>
                    <Text variant="body" color="notselected">
                        Estado general de diagnósticos y consultas.
                    </Text>
                </View>
            )}

            {metricsQuery.isLoading ? (
                <Text color="notselected">Cargando métricas…</Text>
            ) : null}

            {metricsQuery.isError ? (
                <Text color="danger">
                    No se pudieron cargar las métricas del sistema.
                </Text>
            ) : null}

            {metrics ? (
                <>
                    <View style={styles.kpis}>
                        <Kpi
                            label="DIAGNÓSTICOS"
                            value={String(totalDiagnoses)}
                        />
                        <Kpi
                            label="BAJA CONFIANZA"
                            value={formatPercent(metrics.low_confidence_pct)}
                        />
                        <Kpi
                            label="PRECISIÓN DEL MODELO"
                            value={formatPercent(metrics.model_precision)}
                        />
                        <Kpi
                            label="CONSULTAS ACTIVAS"
                            value={String(activeConsultations)}
                        />
                    </View>

                    <View style={styles.charts}>
                        <DiagnosesTrendChart
                            data={metrics.diagnoses_by_day}
                        />
                        <ConsultationsStatusChart
                            data={metrics.consultations_by_status}
                        />
                    </View>
                </>
            ) : null}
        </>
    );
}
