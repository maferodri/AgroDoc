/**
 * Documento: lobby del agricultor (web).
 * La web es de consulta: el diagnóstico por cámara vive solo en la app móvil.
 * El inicio resume sus cultivos y diagnósticos con accesos directos y muestra
 * un consejo fijo. Las secciones sin backend (consultas, notificaciones y
 * pronóstico) no se dibujan todavía.
 */
import { useMemo } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useNavigate } from 'react-router-dom';
import { useAuth, useCrops, useDiagnoses } from '@agrodoc/features';
import { Badge, GreetingTitle, Icon, Text, useTheme } from '@agrodoc/ui';
import { FarmerLayout } from '../../layouts/FarmerLayout';
import { ROUTES } from '../../router/routes';
import leavesDark from '../../assets/landing/leaves-dark.webp';
import leafProblem from '../../assets/landing/leaf-problem.webp';
import { getStyles } from './FarmerLobby.styles';

/** Consejo fijo del día; el pronóstico real llegará con su épica. */
const DAILY_TIP = 'Revisa tus sensores de humedad si la helada es fuerte.';

/** Cantidad de diagnósticos recientes que caben en el resumen. */
const RECENT_LIMIT = 3;

/**
 * Etiqueta y variante del badge según la confianza del diagnóstico.
 * Mantiene el mismo lenguaje de estados que el resto de la app.
 */
function diagnosisStatus(percent) {
    if (percent >= 80) {
        return { label: 'Saludable', variant: 'healthy' };
    }

    if (percent >= 50) {
        return { label: 'Atención', variant: 'warning' };
    }

    return { label: 'Revisión', variant: 'danger' };
}

export default function FarmerLobby() {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const navigate = useNavigate();
    const { user } = useAuth();
    const cropsQuery = useCrops();
    const diagnosesQuery = useDiagnoses();
    const crops = cropsQuery.data ?? [];
    const diagnoses = diagnosesQuery.data ?? [];

    const activeCrops = crops.filter((crop) => crop.status === 'active').length;

    // Los más recientes primero; el backend no garantiza el orden.
    const recent = useMemo(
        () =>
            [...(diagnosesQuery.data ?? [])]
                .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                .slice(0, RECENT_LIMIT),
        [diagnosesQuery.data]
    );

    const cropName = (cropId) =>
        crops.find((crop) => crop.id === cropId)?.name ?? 'Cultivo';

    return (
        <FarmerLayout activeKey="home" onBack={() => navigate(-1)}>
            <GreetingTitle
                greeting="Buenos Días"
                name={user?.full_name ?? 'Agricultor'}
            />

            <View style={styles.heroRow}>
                <Pressable
                    onPress={() => navigate(ROUTES.farmerCrops)}
                    accessibilityRole="button"
                    accessibilityLabel="Ir a Mis Cultivos"
                    style={({ pressed }) => [
                        styles.heroCard,
                        pressed && styles.pressed,
                    ]}
                >
                    <Image
                        source={{ uri: leavesDark }}
                        style={styles.heroImage}
                        resizeMode="cover"
                        accessible={false}
                    />
                    <View style={styles.heroShade} />
                    <View style={styles.heroContent}>
                        <Icon
                            name="leaf"
                            size={theme.typography.fontSize.xl}
                            color={theme.colors.textOnPrimary}
                        />
                        <View style={styles.heroBody}>
                            <Text style={styles.heroTitle}>Mis Cultivos</Text>
                            <Text style={styles.heroSubtitle}>
                                {activeCrops}{' '}
                                {activeCrops === 1 ? 'Activo' : 'Activos'}
                            </Text>
                        </View>
                    </View>
                    <View style={styles.heroArrow}>
                        <Icon
                            name="arrowLeft"
                            size={theme.typography.fontSize.lg}
                            color={theme.colors.primary}
                            style={styles.arrowRight}
                        />
                    </View>
                </Pressable>

                <Pressable
                    onPress={() => navigate(ROUTES.farmerHistory)}
                    accessibilityRole="button"
                    accessibilityLabel="Ir al historial de diagnósticos"
                    style={({ pressed }) => [
                        styles.heroCard,
                        pressed && styles.pressed,
                    ]}
                >
                    <Image
                        source={{ uri: leafProblem }}
                        style={styles.heroImage}
                        resizeMode="cover"
                        accessible={false}
                    />
                    <View style={styles.heroShade} />
                    <View style={styles.heroContent}>
                        <Icon
                            name="history"
                            size={theme.typography.fontSize.xl}
                            color={theme.colors.textOnPrimary}
                        />
                        <View style={styles.heroBody}>
                            <Text style={styles.heroTitle}>
                                Historial De Diagnósticos
                            </Text>
                            <Text style={styles.heroSubtitle}>
                                {diagnoses.length}{' '}
                                {diagnoses.length === 1 ? 'Reporte' : 'Reportes'}
                            </Text>
                        </View>
                    </View>
                    <View style={styles.heroArrow}>
                        <Icon
                            name="arrowLeft"
                            size={theme.typography.fontSize.lg}
                            color={theme.colors.primary}
                            style={styles.arrowRight}
                        />
                    </View>
                </Pressable>
            </View>

            <View style={styles.summaryRow}>
                <View style={styles.summaryColumn}>
                    <Text variant="subtitle">Resumen Reciente</Text>

                    {diagnosesQuery.isError ? (
                        <Text color="danger">
                            No se pudo cargar el resumen de diagnósticos.
                        </Text>
                    ) : null}

                    {!diagnosesQuery.isError && recent.length === 0 ? (
                        <View style={styles.empty}>
                            <Text color="notselected">
                                Aún no hay diagnósticos registrados. Toma una
                                foto desde la app móvil para comenzar.
                            </Text>
                        </View>
                    ) : null}

                    {recent.map((diagnosis) => {
                        const status = diagnosisStatus(
                            diagnosis.confidence_percent
                        );

                        return (
                            <Pressable
                                key={diagnosis.id}
                                onPress={() =>
                                    navigate(
                                        `${ROUTES.farmerHistory}/${diagnosis.id}`
                                    )
                                }
                                accessibilityRole="button"
                                accessibilityLabel={`Ver diagnóstico de ${cropName(diagnosis.crop_id)}`}
                                style={({ pressed }) => [
                                    styles.recentRow,
                                    pressed && styles.pressed,
                                ]}
                            >
                                <Icon
                                    name="checkCircle"
                                    size={theme.typography.fontSize.lg}
                                    color={theme.colors.primary}
                                />
                                <View style={styles.recentBody}>
                                    <Text variant="caption" color="notselected">
                                        Análisis Completado:
                                    </Text>
                                    <Text variant="label">
                                        {cropName(diagnosis.crop_id)}
                                        {diagnosis.pest_common_name
                                            ? ` (${diagnosis.pest_common_name})`
                                            : ''}
                                    </Text>
                                </View>
                                <Badge variant={status.variant}>
                                    {status.label}
                                </Badge>
                            </Pressable>
                        );
                    })}
                </View>

                <View style={styles.tipCard}>
                    <View style={styles.tipIcon}>
                        <Icon
                            name="info"
                            size={theme.typography.fontSize.lg}
                            color={theme.colors.primary}
                        />
                    </View>
                    <Text variant="subtitle" color="primary">
                        Consejo del Día
                    </Text>
                    <View style={styles.tipRule} />
                    <Text color="text" align="center">
                        {DAILY_TIP}
                    </Text>
                </View>
            </View>
        </FarmerLayout>
    );
}
