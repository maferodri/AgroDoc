/**
 * Documento: detalle de cultivo (móvil).
 * Muestra los datos que devuelve `GET /crops`: lote, tipo, fecha, estado y
 * coordenadas. Desde aquí se abre la edición; el backend no acepta cambios de
 * ubicación y las recomendaciones siguen pendientes.
 */
import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import {
    CROP_STATUS_LABELS,
    formatCoordinates,
    formatCropDate,
    getCropSubtitle,
    getCropTypeName,
    useCropTypes,
} from '@agrodoc/features';
import { Badge, Button, CropCard, Text, useTheme } from '@agrodoc/ui';
import { FadeView } from '../../components/FadeView/FadeView';
import { CropLocationMap } from '../../components/CropLocationMap';
import { TopBar } from '../../components/TopBar';
import { getStyles } from './CropDetailScreen.styles';

/** Variante visual del estado del cultivo. */
const BADGE_BY_STATUS = {
    active: 'healthy',
    harvested: 'warning',
    discarded: 'danger',
};

/**
 * @param {object} crop Cultivo del contrato `GET /crops`.
 * @param {() => void} onBack Vuelve a la lista de cultivos.
 * @param {() => void} onEdit Abre la edición del cultivo.
 * @param {() => void} [onOpenHistory] Abre el historial de diagnósticos del lote.
 */
export default function CropDetailScreen({
    crop,
    onBack,
    onEdit,
    onOpenHistory,
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const cropTypes = useCropTypes();
    const typeName = getCropTypeName(crop, cropTypes.data ?? []);

    // Solo se listan campos con dato real; el contrato no tiene área ni lugar.
    const specs = [
        {
            label: 'Coordenadas',
            value: formatCoordinates(crop),
        },
        { label: 'Nombre Del Lote', value: crop.name },
        ...(typeName
            ? [{ label: 'Tipo De Cultivo', value: typeName }]
            : []),
        ...(crop.planted_on
            ? [
                  {
                      label: 'Fecha De Siembra',
                      value: formatCropDate(crop.planted_on),
                  },
              ]
            : []),
    ];

    return (
        <View style={styles.screen}>
            <TopBar
                title="Detalles Cultivo"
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

            <FadeView>
                <ScrollView contentContainerStyle={styles.content}>
                    <CropCard
                        name={crop.name}
                        subtitle={getCropSubtitle(crop)}
                    />

                    <Badge variant={BADGE_BY_STATUS[crop.status] ?? 'healthy'}>
                        {CROP_STATUS_LABELS[crop.status] ?? crop.status}
                    </Badge>

                    <CropLocationMap coordinates={crop} readOnly />

                    <Text variant="subtitle" color="primary">
                        Especificaciones Técnicas
                    </Text>

                    <View style={styles.grid}>
                        {specs.map((spec) => (
                            <View key={spec.label} style={styles.spec}>
                                <Text variant="label" color="text">
                                    {spec.label}
                                </Text>
                                <Text variant="caption" color="notselected">
                                    {spec.value}
                                </Text>
                            </View>
                        ))}
                    </View>

                    {/* Edición limitada a tipo, estado y etapa; lote, fecha y ubicación son inmutables. */}
                    <Button
                        title="Editar Información"
                        onPress={onEdit}
                        fullWidth
                    />
                    <Button
                        title="Historial de diagnósticos"
                        variant="outline"
                        fullWidth
                        onPress={onOpenHistory}
                    />
                </ScrollView>
            </FadeView>
        </View>
    );
}
