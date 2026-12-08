/**
 * Documento: gráficos Recharts del panel de administración (solo web).
 * Reciben datos ya validados y un resumen textual para lectores de pantalla.
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Legend,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { Badge, Text, useTheme } from '@agrodoc/ui';
import { getStyles } from './AdminCharts.styles';

const MONTHS = [
    'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
    'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic',
];

const STATUS_LABELS = {
    open: 'Abiertas',
    assigned: 'Asignadas',
    answered: 'Respondidas',
    closed: 'Cerradas',
    cancelled: 'Canceladas',
};

const STATUS_ORDER = ['open', 'assigned', 'answered', 'closed', 'cancelled'];

const PLAN_LABELS = {
    basic: 'Básico',
    premium: 'Premium',
};

/** Formatea `YYYY-MM-DD` como "05 Ene" sin depender del locale del navegador. */
function formatDay(value) {
    const date = new Date(`${value}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return `${String(date.getUTCDate()).padStart(2, '0')} ${MONTHS[date.getUTCMonth()]}`;
}

/**
 * Tarjeta con título, descripción, gráfico y resumen textual.
 *
 * @param {string} title Título del gráfico.
 * @param {string} [subtitle] Nota bajo el título.
 * @param {string} summary Resumen para lectores de pantalla.
 * @param {React.ReactNode} [action] Controles a la derecha del título.
 * @param {React.ReactNode} children Gráfico o estado vacío.
 */
function ChartCard({ title, subtitle, summary, action, children }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);

    return (
        <View style={styles.card}>
            <View style={styles.heading}>
                <View style={styles.headingText}>
                    <Text style={styles.title}>{title}</Text>
                    {subtitle ? (
                        <Text variant="caption" color="notselected">
                            {subtitle}
                        </Text>
                    ) : null}
                </View>
                {action}
            </View>

            <View
                accessibilityRole="img"
                accessibilityLabel={`${title}. ${summary}`}
                style={styles.chart}
            >
                {children}
            </View>

            <Text variant="caption" color="notselected">
                {summary}
            </Text>
        </View>
    );
}

/** Diagnósticos por día en un área suave. */
export function DiagnosesTrendChart({ data = [] }) {
    const theme = useTheme();

    if (data.length === 0) {
        return (
            <ChartCard
                title="Diagnósticos por día"
                subtitle="Últimos 14 días"
                summary="Sin diagnósticos registrados todavía."
            >
                <Text color="notselected">Sin datos todavía.</Text>
            </ChartCard>
        );
    }

    const total = data.reduce((sum, row) => sum + row.count, 0);
    const summary = `${total} diagnósticos en los últimos ${data.length} días.`;

    return (
        <ChartCard
            title="Diagnósticos por día"
            subtitle={`Últimos ${data.length} días`}
            summary={summary}
        >
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                    data={data}
                    margin={{ top: 8, right: 8, bottom: 0, left: -16 }}
                >
                    <defs>
                        <linearGradient
                            id="diagnoses-fill"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                        >
                            <stop
                                offset="0%"
                                stopColor={theme.colors.primary}
                                stopOpacity={0.35}
                            />
                            <stop
                                offset="100%"
                                stopColor={theme.colors.primary}
                                stopOpacity={0}
                            />
                        </linearGradient>
                    </defs>
                    <CartesianGrid
                        strokeDasharray="3 3"
                        stroke={theme.colors.border}
                        vertical={false}
                    />
                    <XAxis
                        dataKey="date"
                        tickFormatter={formatDay}
                        tick={{ fill: theme.colors.notselected, fontSize: 12 }}
                        tickLine={false}
                        axisLine={false}
                        minTickGap={16}
                    />
                    <YAxis
                        allowDecimals={false}
                        tick={{ fill: theme.colors.notselected, fontSize: 12 }}
                        tickLine={false}
                        axisLine={false}
                    />
                    <Tooltip
                        labelFormatter={formatDay}
                        formatter={(value) => [value, 'Diagnósticos']}
                        contentStyle={{
                            borderRadius: 8,
                            borderColor: theme.colors.border,
                            fontSize: 12,
                        }}
                    />
                    <Area
                        type="monotone"
                        dataKey="count"
                        stroke={theme.colors.primary}
                        strokeWidth={2}
                        fill="url(#diagnoses-fill)"
                        isAnimationActive={false}
                    />
                </AreaChart>
            </ResponsiveContainer>
        </ChartCard>
    );
}

/** Consultas agrupadas por estado. */
export function ConsultationsStatusChart({ data = [] }) {
    const theme = useTheme();

    const statusColors = {
        open: theme.colors.warning,
        assigned: theme.colors.primary,
        answered: theme.colors.success,
        closed: theme.colors.notselected,
        cancelled: theme.colors.danger,
    };

    const rows = [...data]
        .sort(
            (a, b) =>
                STATUS_ORDER.indexOf(a.status) -
                STATUS_ORDER.indexOf(b.status)
        )
        .map((row) => ({
            ...row,
            label: STATUS_LABELS[row.status] ?? row.status,
            fill: statusColors[row.status] ?? theme.colors.primary,
        }));

    const total = rows.reduce((sum, row) => sum + row.count, 0);
    const summary =
        total === 0
            ? 'Sin consultas registradas todavía.'
            : `Total: ${total}. ${rows
                  .map((row) => `${row.label}: ${row.count}`)
                  .join(', ')}.`;

    return (
        <ChartCard
            title="Consultas por estado"
            subtitle="Casos escalados a agrónomos"
            summary={summary}
            action={
                total > 0 ? (
                    <Badge>{`${total} ${total === 1 ? 'caso' : 'casos'}`}</Badge>
                ) : null
            }
        >
            {rows.length === 0 ? (
                <Text color="notselected">Sin datos todavía.</Text>
            ) : (
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                        data={rows}
                        margin={{ top: 8, right: 8, bottom: 0, left: -16 }}
                    >
                        <CartesianGrid
                            strokeDasharray="3 3"
                            stroke={theme.colors.border}
                            vertical={false}
                        />
                        <XAxis
                            dataKey="label"
                            tick={{ fill: theme.colors.notselected, fontSize: 12 }}
                            tickLine={false}
                            axisLine={false}
                        />
                        <YAxis
                            allowDecimals={false}
                            tick={{ fill: theme.colors.notselected, fontSize: 12 }}
                            tickLine={false}
                            axisLine={false}
                        />
                        <Tooltip
                            formatter={(value) => [value, 'Consultas']}
                            contentStyle={{
                                borderRadius: 8,
                                borderColor: theme.colors.border,
                                fontSize: 12,
                            }}
                        />
                        <Bar
                            dataKey="count"
                            radius={[6, 6, 0, 0]}
                            label={{
                                position: 'top',
                                fill: theme.colors.text,
                                fontSize: 12,
                            }}
                        >
                            {rows.map((row) => (
                                <Cell key={row.status} fill={row.fill} />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            )}
        </ChartCard>
    );
}

/** Distribución de usuarios por plan de suscripción. */
export function PlanDistributionChart({ data = [] }) {
    const theme = useTheme();

    const planColors = {
        basic: theme.colors.track,
        premium: theme.colors.primary,
    };

    const rows = data.map((row) => ({
        ...row,
        label: PLAN_LABELS[row.plan] ?? row.plan,
        fill: planColors[row.plan] ?? theme.colors.notselected,
    }));

    const total = rows.reduce((sum, row) => sum + row.count, 0);
    const summary =
        total === 0
            ? 'Sin usuarios registrados todavía.'
            : `Total: ${total}. ${rows
                  .map((row) => `${row.label}: ${row.count}`)
                  .join(', ')}.`;

    return (
        <ChartCard
            title="Usuarios por plan"
            subtitle="Distribución actual de suscripciones"
            summary={summary}
            action={
                total > 0 ? (
                    <Badge>{`${total} ${total === 1 ? 'usuario' : 'usuarios'}`}</Badge>
                ) : null
            }
        >
            {rows.length === 0 ? (
                <Text color="notselected">Sin datos todavía.</Text>
            ) : (
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={rows}
                            dataKey="count"
                            nameKey="label"
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={96}
                            paddingAngle={2}
                            isAnimationActive={false}
                        >
                            {rows.map((row) => (
                                <Cell key={row.plan} fill={row.fill} />
                            ))}
                        </Pie>
                        <Tooltip
                            formatter={(value) => [value, 'Usuarios']}
                            contentStyle={{
                                borderRadius: 8,
                                borderColor: theme.colors.border,
                                fontSize: 12,
                            }}
                        />
                        <Legend
                            formatter={(value) => (
                                <span style={{ color: theme.colors.text }}>
                                    {value}
                                </span>
                            )}
                        />
                    </PieChart>
                </ResponsiveContainer>
            )}
        </ChartCard>
    );
}
