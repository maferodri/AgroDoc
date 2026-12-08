/**
 * Documento: página de suscripciones del administrador (web).
 * Muestra solo la distribución de usuarios entre los planes básico y premium.
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import { useAdminMetrics } from '@agrodoc/features';
import { Text, useTheme } from '@agrodoc/ui';
import { PlanDistributionChart } from '../../components/AdminCharts/AdminCharts';
import { getStyles } from './SubscriptionsPage.styles';

export default function SubscriptionsPage() {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const metricsQuery = useAdminMetrics();
    const plans = metricsQuery.data?.users_by_plan ?? [];
    const total = plans.reduce((sum, row) => sum + row.count, 0);

    return (
        <>
            <View style={styles.header}>
                <Text variant="title">Suscripciones</Text>
                <Text variant="body" color="notselected">
                    Usuarios activos por plan.
                </Text>
            </View>

            {metricsQuery.isLoading ? (
                <Text color="notselected">Cargando suscripciones…</Text>
            ) : null}

            {metricsQuery.isError ? (
                <Text color="danger">
                    No se pudieron cargar las suscripciones.
                </Text>
            ) : null}

            {metricsQuery.isSuccess ? (
                <>
                    <View style={styles.summary}>
                        <Text variant="caption" color="notselected">
                            TOTAL DE USUARIOS
                        </Text>
                        <Text variant="subtitle">{total}</Text>
                    </View>

                    <PlanDistributionChart data={plans} />
                </>
            ) : null}
        </>
    );
}
