/**
 * Documento: inicio del agricultor (móvil).
 * Home con saludo, accesos fotográficos a cultivos e historial, resumen de los
 * últimos diagnósticos y la cámara en la acción central de la barra inferior.
 * Las vistas se cambian con un estado; en web cada cambio empuja historial
 * para que "atrás" funcione.
 */
import { useCallback, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { useAuth, useCrops, useDiagnoses } from '@agrodoc/features';
import {
    Badge,
    Divider,
    GreetingTitle,
    Icon,
    Text,
    useTheme,
} from '@agrodoc/ui';
import { BottomNav } from '../../components/BottomNav';
import { FadeView } from '../../components/FadeView/FadeView';
import { TopBar } from '../../components/TopBar';
import { useHistoryView } from '../../config/useHistoryView';
import leavesDark from '../../../assets/hero/leaves-dark.webp';
import leafProblem from '../../../assets/hero/leaf-problem.webp';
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

/** Cantidad de diagnósticos recientes que caben en el resumen. */
const RECENT_LIMIT = 3;

/**
 * Etiqueta y variante del badge según la confianza del diagnóstico.
 * Mantiene el mismo lenguaje de estados que la web y el historial.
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
    const cropsQuery = useCrops();
    const diagnosesQuery = useDiagnoses();
    const crops = cropsQuery.data ?? [];
    const diagnoses = diagnosesQuery.data ?? [];
    const activeCrops = crops.filter((crop) => crop.status === 'active').length;
    const [view, setView] = useState('home');
    const [photo, setPhoto] = useState(null);
    const [photoPart, setPhotoPart] = useState(null);
    const [prediction, setPrediction] = useState(null);
    const [selectedDiagnosis, setSelectedDiagnosis] = useState(null);
    const [historyCrop, setHistoryCrop] = useState(null);
    const [crop, setCrop] = useState(null);

    // Navegación con historial (web) sobre el estado local.
    const navigate = useHistoryView(view, setView);
    const goHome = useCallback(() => navigate('home'), [navigate]);

    // Los más recientes primero; el backend no garantiza el orden.
    const recent = useMemo(
        () =>
            [...(diagnosesQuery.data ?? [])]
                .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                .slice(0, RECENT_LIMIT),
        [diagnosesQuery.data]
    );

    const cropName = (cropId) =>
        crops.find((item) => item.id === cropId)?.name ?? 'Cultivo';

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
                onBack={() => navigate('history')}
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
                rightActions={[
                    {
                        icon: 'bell',
                        label: 'Notificaciones',
                        disabled: true,
                    },
                ]}
            />

            <FadeView>
                <ScrollView contentContainerStyle={styles.content}>
                    <GreetingTitle
                        greeting="Buenos Días"
                        name={user?.full_name ?? 'Agricultor'}
                    />

                    {/* Accesos principales con fotografía de fondo. */}
                    <Pressable
                        onPress={() => navigate('crops')}
                        accessibilityRole="button"
                        accessibilityLabel="Ir a Mis Cultivos"
                        style={({ pressed }) => [
                            styles.heroCard,
                            pressed && styles.pressed,
                        ]}
                    >
                        <Image
                            source={leavesDark}
                            style={styles.heroImage}
                            resizeMode="cover"
                            accessible={false}
                        />
                        <View style={styles.heroShade} />
                        <View style={styles.heroContent}>
                            <Icon
                                name="leaf"
                                size={theme.typography.fontSize.lg}
                                color={theme.colors.textOnPrimary}
                            />
                            <Text variant="subtitle" color="textOnPrimary">
                                Mis Cultivos
                            </Text>
                            <Text variant="caption" color="textOnPrimary">
                                {activeCrops}{' '}
                                {activeCrops === 1 ? 'Activo' : 'Activos'}
                            </Text>
                        </View>
                    </Pressable>

                    <Pressable
                        onPress={() => {
                            setHistoryCrop(null);
                            navigate('history');
                        }}
                        accessibilityRole="button"
                        accessibilityLabel="Ir al historial de diagnósticos"
                        style={({ pressed }) => [
                            styles.heroCard,
                            pressed && styles.pressed,
                        ]}
                    >
                        <Image
                            source={leafProblem}
                            style={styles.heroImage}
                            resizeMode="cover"
                            accessible={false}
                        />
                        <View style={styles.heroShade} />
                        <View style={styles.heroContent}>
                            <Icon
                                name="history"
                                size={theme.typography.fontSize.lg}
                                color={theme.colors.textOnPrimary}
                            />
                            <Text variant="subtitle" color="textOnPrimary">
                                Historial De Diagnósticos
                            </Text>
                            <Text variant="caption" color="textOnPrimary">
                                {diagnoses.length}{' '}
                                {diagnoses.length === 1
                                    ? 'Reporte'
                                    : 'Reportes'}
                            </Text>
                        </View>
                    </Pressable>

                    {/* Resumen: últimos diagnósticos guardados. */}
                    <View style={styles.summary}>
                        <Text variant="subtitle" color="primary">
                            Resumen Reciente
                        </Text>
                        <Divider />

                        {diagnosesQuery.isError ? (
                            <Text color="danger">
                                No se pudo cargar el resumen de diagnósticos.
                            </Text>
                        ) : null}

                        {!diagnosesQuery.isError && recent.length === 0 ? (
                            <Text color="notselected">
                                Aún no hay diagnósticos registrados. Toma una
                                foto con la cámara para comenzar.
                            </Text>
                        ) : null}

                        {recent.map((diagnosis) => {
                            const status = diagnosisStatus(
                                diagnosis.confidence_percent
                            );

                            return (
                                <Pressable
                                    key={diagnosis.id}
                                    onPress={() => {
                                        setSelectedDiagnosis(diagnosis);
                                        navigate('diagnosisDetail');
                                    }}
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
                                        <Text
                                            variant="caption"
                                            color="notselected"
                                        >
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
                </ScrollView>
            </FadeView>

            <BottomNav
                activeKey="home"
                onCapture={() => navigate('camera')}
                onSelect={goToSection}
            />
        </View>
    );
}
