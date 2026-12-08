/**
 * Documento: exportación de las métricas del panel admin a CSV.
 * Convierte la respuesta de `GET /admin/metrics` en un CSV plano (secciones,
 * etiquetas en español) para abrirlo en hojas de cálculo. La descarga del
 * archivo vive en `exportMetricsCsv`; `buildMetricsCsv` queda puro para probar.
 */

/** Etiquetas de estado de consulta (mismas que los gráficos). */
const STATUS_LABELS = {
    open: 'Abiertas',
    assigned: 'Asignadas',
    answered: 'Respondidas',
    closed: 'Cerradas',
    cancelled: 'Canceladas',
};

/** Etiquetas de plan de suscripción. */
const PLAN_LABELS = {
    basic: 'Básico',
    premium: 'Premium',
};

/** Neutraliza el CSV injection y escapa comillas y saltos de línea. */
function cell(value) {
    const text = String(value ?? '');

    if (/^[=+\-@\t]/.test(text)) {
        return `"'${text.replace(/"/g, '""')}"`;
    }

    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Formatea una proporción 0–1 como porcentaje legible; `null` es "—". */
function percent(value) {
    return value == null ? '—' : `${Math.round(value * 100)}%`;
}

/**
 * Construye el CSV de las métricas por secciones.
 *
 * @param {object} metrics Respuesta validada de `/admin/metrics`.
 * @returns {string} CSV con encabezados, listo para descargar.
 */
export function buildMetricsCsv(metrics) {
    const totalDiagnoses = metrics.diagnoses_by_day.reduce(
        (sum, row) => sum + row.count,
        0
    );
    const activeConsultations = metrics.consultations_by_status
        .filter((row) => row.status === 'open' || row.status === 'assigned')
        .reduce((sum, row) => sum + row.count, 0);

    const rows = [
        ['Resumen', 'Métrica', 'Valor'],
        ['Resumen', 'Diagnósticos', totalDiagnoses],
        ['Resumen', 'Baja confianza', percent(metrics.low_confidence_pct)],
        ['Resumen', 'Precisión del modelo', percent(metrics.model_precision)],
        ['Resumen', 'Consultas activas', activeConsultations],
        ['Diagnósticos por día', 'Fecha', 'Diagnósticos'],
        ...metrics.diagnoses_by_day.map((row) => [
            'Diagnósticos por día',
            row.date,
            row.count,
        ]),
        ['Consultas por estado', 'Estado', 'Consultas'],
        ...metrics.consultations_by_status.map((row) => [
            'Consultas por estado',
            STATUS_LABELS[row.status] ?? row.status,
            row.count,
        ]),
        ['Usuarios por plan', 'Plan', 'Usuarios'],
        ...metrics.users_by_plan.map((row) => [
            'Usuarios por plan',
            PLAN_LABELS[row.plan] ?? row.plan,
            row.count,
        ]),
    ];

    // BOM para que Excel respete los acentos al abrir el archivo.
    return `\uFEFF${rows.map((row) => row.map(cell).join(',')).join('\r\n')}`;
}

/** Fecha actual en formato `YYYY-MM-DD` para el nombre del archivo. */
function todayIso() {
    return new Date().toISOString().slice(0, 10);
}

/**
 * Descarga las métricas como `agrodoc-metricas-YYYY-MM-DD.csv`.
 *
 * @param {object} metrics Respuesta validada de `/admin/metrics`.
 */
export function exportMetricsCsv(metrics) {
    const blob = new Blob([buildMetricsCsv(metrics)], {
        type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `agrodoc-metricas-${todayIso()}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}
