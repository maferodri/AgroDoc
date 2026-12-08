/**
 * Documento: cultivos del agricultor (móvil).
 * Lista los cultivos reales de `GET /crops` con la barra superior, la barra
 * inferior y el botón flotante de alta (deshabilitado hasta la próxima épica).
 */
import { useMemo } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { getCropSubtitle, useCrops } from '@agrodoc/features';
import { CropCard, Icon, Text, useTheme } from '@agrodoc/ui';
import { BottomNav } from '../../components/BottomNav';
import { TopBar } from '../../components/TopBar';
import { getStyles } from './CropsScreen.styles';

/**
 * @param {() => void} onBack Vuelve al inicio.
 * @param {(key: string) => void} onNavigate Cambia de sección desde la barra inferior.
 * @param {() => void} onCapture Abre la cámara.
 */
export default function CropsScreen({ onBack, onNavigate, onCapture }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const cropsQuery = useCrops();
    const crops = cropsQuery.data ?? [];
    const hasCrops = crops.length > 0;

    return (
        <View style={styles.screen}>
            <TopBar
                title="Cultivos"
                leftAction={{
                    icon: 'chevronLeft',
                    label: 'Regresar',
                    onPress: onBack,
                }}
                rightActions={[
                    {
                        icon: 'bell',
                        label: 'Notificaciones',
                        disabled: true,
                    },
                ]}
            />

            <ScrollView contentContainerStyle={styles.content}>
                {cropsQuery.isLoading ? (
                    <Text color="notselected">Cargando cultivos…</Text>
                ) : null}

                {cropsQuery.isError ? (
                    <Text color="danger">
                        No se pudieron cargar tus cultivos.
                    </Text>
                ) : null}

                {crops.map((crop) => (
                    <CropCard
                        key={crop.id}
                        name={crop.name}
                        subtitle={getCropSubtitle(crop)}
                    />
                ))}

                {cropsQuery.isSuccess ? (
                    <View style={styles.notice}>
                        <Text variant="body" color="primary">
                            {hasCrops
                                ? 'No hay más cultivos registrados. Utiliza el botón posterior para agregar un nuevo registro a tu gestión.'
                                : 'Aún no tienes cultivos registrados. Utiliza el botón + para agregar el primero.'}
                        </Text>
                    </View>
                ) : null}
            </ScrollView>

            {/* Alta de lote pendiente: visible pero deshabilitada. */}
            <Pressable
                disabled
                accessibilityRole="button"
                accessibilityLabel="Nuevo lote"
                accessibilityState={{ disabled: true }}
                style={styles.fab}
            >
                <Icon
                    name="plus"
                    size={theme.typography.fontSize.xxl}
                    color={theme.colors.textOnPrimary}
                />
            </Pressable>

            <BottomNav
                activeKey="crops"
                onSelect={onNavigate}
                onCapture={onCapture}
            />
        </View>
    );
}
