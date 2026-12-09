/**
 * Documento: inicio del agricultor (móvil).
 * Home con saludo y acceso rápido al diagnóstico, la cámara desde la acción
 * central y el perfil desde la barra superior. Las vistas se cambian con un
 * estado; en web cada cambio empuja historial para que "atrás" funcione.
 */
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import {
    formatDiagnosisDate,
    useAuth,
    useCrops,
    useDiagnoses,
} from '@agrodoc/features';
import {
    Badge,
    Button,
    ConfidenceBar,
    GreetingTitle,
    Icon,
    Text,
    useTheme,
} from '@agrodoc/ui';
import { BottomNav } from '../../components/BottomNav';
import { FadeView } from '../../components/FadeView/FadeView';
import { TopBar } from '../../components/TopBar';
import { useHistoryView } from '../../config/useHistoryView';
import CameraScreen from './CameraScreen';
import CropDetailScreen from './CropDetailScreen';
import CropEditScreen from './CropEditScreen';
import CropFormScreen from './CropFormScreen';
import CropsScreen from './CropsScreen';
import DiagnosisDetailScreen from './DiagnosisDetailScreen';
import DiagnosisHistoryScreen from './DiagnosisHistoryScreen';
import DiagnosisResultScreen from './DiagnosisResultScreen';
import PhotoVerificationScreen from './PhotoVerificationScreen';
import ProfileScreen from './ProfileScreen';
import { getStyles } from './FarmerLobbyScreen.styles';

/**
 * Estado legible del último diagnóstico según su confianza.
 * El listado de `GET /diagnoses` no incluye el estado de la consulta; se usa
 * el nivel de confianza, que sí viene en cada fila.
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

export default function FarmerLobbyScreen() {
    const theme = useTheme();
    const styles = getStyles(theme);
    const { user } = useAuth();
    const [view, setView] = useState('home');
    const [photo, setPhoto] = useState(null);
    const [photoPart, setPhotoPart] = useState(null);
    const [prediction, setPrediction] = useState(null);
    const [selectedDiagnosis, setSelectedDiagnosis] = useState(null);
    const [historyCrop, setHistoryCrop] = useState(null);
    const [crop, setCrop] = useState(null);
    // Origen del detalle: el botón regresar vuelve a inicio o al historial.
    const [detailOrigin, setDetailOrigin] = useState('history');

    // Datos para el resumen del inicio.
    const cropsQuery = useCrops();
    const diagnosesQuery = useDiagnoses();
    const crops = cropsQuery.data ?? [];
    const activeCrops = crops.filter(
        (item) => item.status === 'active'
    ).length;
    // El backend no garantiza el orden: el más reciente primero.
    const latestDiagnosis = useMemo(() => {
        const sorted = [...(diagnosesQuery.data ?? [])].sort(
            (a, b) => new Date(b.created_at) - new Date(a.created_at)
        );

        return sorted[0] ?? null;
    }, [diagnosesQuery.data]);
    const cropName = (cropId) =>
        crops.find((item) => item.id === cropId)?.name ?? 'Cultivo';

    // Navegación con historial (web) sobre el estado local.
    const navigate = useHistoryView(view, setView);
    const goHome = useCallback(() => navigate('home'), [navigate]);

    // Destino único para la barra inferior en todas las pantallas.
    const goToSection = useCallback(
        (key) => {
            if (key === 'home') {
                goHome();
            }

            if (key === 'crops') {
                navigate('crops');
            }

            if (key === 'history') {
                setHistoryCrop(null);
                navigate('history');
            }

            if (key === 'settings') {
                navigate('profile');
            }
        },
        [goHome, navigate]
    );

    // Cada vista se monta con la misma transición de entrada. La `key` fuerza
    // el remontaje del wrapper cuando cambia la pantalla.
    const renderView = () => {
        if (view === 'camera') {
        return (
            <CameraScreen
                onBack={goHome}
                onCapture={(captured) => {
                    setPhoto(captured);
                    navigate('verify');
                }}
            />
        );
    }

    if (view === 'verify' && photo) {
        return (
            <PhotoVerificationScreen
                photo={photo}
                onBack={goHome}
                onRetake={() => navigate('camera')}
                onReplace={(picked) => setPhoto(picked)}
                onAnalyzed={(result, image) => {
                    setPrediction(result);
                    setPhotoPart(image);
                    navigate('result');
                }}
                onNavigate={goToSection}
            />
        );
    }

    if (view === 'result' && photo && prediction && photoPart) {
        return (
            <DiagnosisResultScreen
                photo={photo}
                image={photoPart}
                prediction={prediction}
                onBack={goHome}
                onCapture={() => navigate('camera')}
                onNavigate={goToSection}
            />
        );
    }

    if (view === 'history') {
        return (
            <DiagnosisHistoryScreen
                crop={historyCrop}
                onBack={() =>
                    historyCrop ? navigate('cropDetail') : goHome()
                }
                onOpenDiagnosis={(selected) => {
                    setDetailOrigin('history');
                    setSelectedDiagnosis(selected);
                    navigate('diagnosisDetail');
                }}
                onCapture={() => navigate('camera')}
                onNavigate={goToSection}
            />
        );
    }

    if (view === 'diagnosisDetail' && selectedDiagnosis) {
        return (
            <DiagnosisDetailScreen
                diagnosisId={selectedDiagnosis.id}
                onBack={() => navigate(detailOrigin)}
            />
        );
    }

    if (view === 'profile') {
        return (
            <ProfileScreen
                onBack={goHome}
                onNavigate={goToSection}
                onCapture={() => navigate('camera')}
            />
        );
    }

    if (view === 'crops') {
        return (
            <CropsScreen
                onBack={goHome}
                onCapture={() => navigate('camera')}
                onNewCrop={() => navigate('newCrop')}
                onOpenCrop={(selected) => {
                    setCrop(selected);
                    navigate('cropDetail');
                }}
                onNavigate={goToSection}
            />
        );
    }

    if (view === 'newCrop') {
        return (
            <CropFormScreen
                onBack={() => navigate('crops')}
                onOpenCrops={() => navigate('crops')}
                onOpenDetail={(created) => {
                    setCrop(created);
                    navigate('cropDetail');
                }}
            />
        );
    }

    if (view === 'cropDetail' && crop) {
        return (
            <CropDetailScreen
                crop={crop}
                onBack={() => navigate('crops')}
                onEdit={() => navigate('editCrop')}
                onOpenHistory={() => {
                    setHistoryCrop(crop);
                    navigate('history');
                }}
            />
        );
    }

    if (view === 'editCrop' && crop) {
        return (
            <CropEditScreen
                crop={crop}
                onBack={() => navigate('cropDetail')}
                onOpenCrops={() => {
                    setCrop(null);
                    navigate('crops');
                }}
                onOpenDetail={(updated) => {
                    setCrop(updated);
                    navigate('cropDetail');
                }}
            />
        );
    }

    return (
        <View style={styles.screen}>
            <TopBar
                title="Inicio"
                leftAction={{
                    icon: 'person',
                    label: 'Perfil',
                    onPress: () => navigate('profile'),
                }}
            />

            <FadeView style={styles.content}>
                <ScrollView
                    contentContainerStyle={styles.scroll}
                    showsVerticalScrollIndicator={false}
                >
                    <GreetingTitle
                        greeting="Buenos Días"
                        name={user?.full_name ?? 'Agricultor'}
                    />

                    {/* Acción rápida: arranca el flujo de diagnóstico. */}
                    <View style={styles.card}>
                        <View style={styles.cardIcon}>
                            <Icon
                                name="leaf"
                                size={theme.typography.fontSize.xl}
                                color={theme.colors.textOnPrimary}
                            />
                        </View>
                        <Text variant="subtitle" color="primary">
                            Revisa tu cultivo
                        </Text>
                        <Text variant="caption" color="notselected">
                            Toma o sube una foto de la hoja y conoce la plaga
                            en segundos.
                        </Text>
                        <Button
                            title="Diagnosticar ahora"
                            fullWidth
                            onPress={() => navigate('camera')}
                        />
                    </View>

                    {/* Resumen de cultivos desde GET /crops. */}
                    <Pressable
                        onPress={() => navigate('crops')}
                        accessibilityRole="button"
                        accessibilityLabel="Ir a Mis Cultivos"
                        style={({ pressed }) => [
                            styles.summaryCard,
                            pressed && styles.pressed,
                        ]}
                    >
                        <View style={styles.summaryIcon}>
                            <Icon
                                name="leaf"
                                size={theme.typography.fontSize.lg}
                                color={theme.colors.primary}
                            />
                        </View>
                        <View style={styles.summaryBody}>
                            <Text variant="subtitle" color="primary">
                                Mis cultivos
                            </Text>
                            <Text variant="caption" color="notselected">
                                {cropsQuery.isLoading
                                    ? 'Cargando…'
                                    : `${activeCrops} activos · ${crops.length} en total`}
                            </Text>
                        </View>
                        <Icon
                            name="arrowLeft"
                            size={theme.typography.fontSize.lg}
                            color={theme.colors.primary}
                            style={styles.arrowRight}
                        />
                    </Pressable>

                    {/* Último diagnóstico desde GET /diagnoses. */}
                    <View style={styles.section}>
                        <Text variant="subtitle" color="primary">
                            Último diagnóstico
                        </Text>

                        {diagnosesQuery.isLoading ? (
                            <Text color="notselected">Cargando…</Text>
                        ) : null}

                        {diagnosesQuery.isError ? (
                            <Text color="danger">
                                No se pudo cargar tu último diagnóstico.
                            </Text>
                        ) : null}

                        {diagnosesQuery.isSuccess && !latestDiagnosis ? (
                            <Text color="notselected">
                                Aún no hay diagnósticos. Toma una foto para
                                crear el primero.
                            </Text>
                        ) : null}

                        {latestDiagnosis ? (
                            <Pressable
                                onPress={() => {
                                    setDetailOrigin('home');
                                    setSelectedDiagnosis(latestDiagnosis);
                                    navigate('diagnosisDetail');
                                }}
                                accessibilityRole="button"
                                accessibilityLabel="Ver último diagnóstico"
                                style={({ pressed }) => [
                                    styles.diagnosisCard,
                                    pressed && styles.pressed,
                                ]}
                            >
                                <View style={styles.diagnosisHeader}>
                                    <Text
                                        variant="subtitle"
                                        color="primary"
                                        numberOfLines={1}
                                        style={styles.diagnosisTitle}
                                    >
                                        {latestDiagnosis.pest_common_name ||
                                            'Diagnóstico'}
                                    </Text>
                                    <Badge
                                        variant={
                                            diagnosisStatus(
                                                latestDiagnosis.confidence_percent
                                            ).variant
                                        }
                                    >
                                        {
                                            diagnosisStatus(
                                                latestDiagnosis.confidence_percent
                                            ).label
                                        }
                                    </Badge>
                                </View>
                                <Text variant="caption" color="notselected">
                                    {cropName(latestDiagnosis.crop_id)} ·{' '}
                                    {formatDiagnosisDate(
                                        latestDiagnosis.created_at
                                    )}
                                </Text>
                                <ConfidenceBar
                                    value={latestDiagnosis.confidence_percent}
                                    label="Confianza"
                                    showHint={false}
                                />
                            </Pressable>
                        ) : null}

                        <Button
                            title="Historial de diagnósticos"
                            variant="ghost"
                            fullWidth
                            onPress={() => {
                                setHistoryCrop(null);
                                navigate('history');
                            }}
                        />
                    </View>
                </ScrollView>
            </FadeView>

            <BottomNav
                activeKey="home"
                onCapture={() => navigate('camera')}
                onSelect={goToSection}
            />
        </View>
    );
    };

    // La cámara usa fondo oscuro; el resto de vistas, el fondo del tema.
    const transitionBackground =
        view === 'camera' ? theme.colors.special : theme.colors.background;

    return (
        <View style={{ flex: 1, backgroundColor: transitionBackground }}>
            <FadeView key={view}>{renderView()}</FadeView>
        </View>
    );
}
