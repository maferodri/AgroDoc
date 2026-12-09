/**
 * Documento: detalle de cultivo (web).
 * Muestra los datos que devuelve `GET /crops`: lote, tipo, fecha, estado y
 * coordenadas. Desde aquí se abre la edición y el historial de diagnósticos del
 * cultivo (la ubicación es inmutable).
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import { useNavigate, useParams } from 'react-router-dom';
import {
    CROP_STATUS_LABELS,
    formatCoordinates,
    formatCropDate,
    getCropSubtitle,
    getCropTypeName,
    useCrops,
    useCropTypes,
} from '@agrodoc/features';
import { Badge, Button, Icon, Text, useTheme } from '@agrodoc/ui';
import { CropLocationMap } from '../../components/CropLocationMap';
import { FarmerLayout } from '../../layouts/FarmerLayout';
import { ROUTES } from '../../router/routes';
import { getStyles } from './CropDetailPage.styles';

/** Variante visual del estado del cultivo. */
const BADGE_BY_STATUS = {
    active: 'healthy',
    harvested: 'warning',
    discarded: 'danger',
};

export default function CropDetailPage() {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const navigate = useNavigate();
    const { cropId } = useParams();
    const cropsQuery = useCrops();
    const cropTypes = useCropTypes();
    const crop = cropsQuery.data?.find((item) => item.id === cropId);
    const goBack = () => navigate(ROUTES.farmerCrops);

    // Solo se listan campos con dato real; el contrato no tiene área ni lugar.
    const specs = crop
        ? [
              { label: 'Nombre Del Lote', value: crop.name },
              ...(getCropTypeName(crop, cropTypes.data ?? [])
                  ? [
                        {
                            label: 'Tipo De Cultivo',
                            value: getCropTypeName(crop, cropTypes.data ?? []),
                        },
                    ]
                  : []),
              ...(crop.planted_on
                  ? [
                        {
                            label: 'Fecha De Siembra',
                            value: formatCropDate(crop.planted_on),
                        },
                    ]
                  : []),
          ]
        : [];

    return (
        <FarmerLayout onBack={goBack}>
            <Text variant="title" color="primary">
                Detalles de Cultivo
            </Text>

            {cropsQuery.isLoading ? (
                <Text color="notselected">Cargando cultivo…</Text>
            ) : null}

            {cropsQuery.isError ? (
                <Text color="danger">
                    No se pudo cargar el cultivo.
                </Text>
            ) : null}

            {cropsQuery.isSuccess && !crop ? (
                <View style={styles.empty}>
                    <Text color="notselected">
                        No encontramos ese cultivo en tu cuenta.
                    </Text>
                    <Button
                        title="Volver a Mis Cultivos"
                        onPress={goBack}
                    />
                </View>
            ) : null}

            {crop ? (
                <View style={styles.grid}>
                    <View style={styles.main}>
                        <CropLocationMap coordinates={crop} readOnly />

                        <View style={styles.coordinates}>
                            <Icon
                                name="geoAlt"
                                size={theme.typography.fontSize.sm}
                                color={theme.colors.primary}
                            />
                            <Text variant="caption">
                                {formatCoordinates(crop)}
                            </Text>
                        </View>

                        <View style={styles.statusCard}>
                            <View style={styles.statusText}>
                                <Text variant="caption" color="notselected">
                                    Monitoreo Actual
                                </Text>
                                <Text variant="subtitle" color="primary">
                                    {getCropSubtitle(crop)}
                                </Text>
                            </View>
                            <Badge
                                variant={
                                    BADGE_BY_STATUS[crop.status] ?? 'healthy'
                                }
                                dot
                            >
                                {CROP_STATUS_LABELS[crop.status] ?? crop.status}
                            </Badge>
                        </View>

                        <Text variant="subtitle" color="primary">
                            Datos Generales
                        </Text>

                        <View style={styles.specsCard}>
                            {specs.map((spec) => (
                                <View key={spec.label} style={styles.spec}>
                                    <Text variant="label" color="notselected">
                                        {spec.label}
                                    </Text>
                                    <Text>{spec.value}</Text>
                                </View>
                            ))}
                        </View>
                    </View>

                    <View style={styles.aside}>
                        <View style={styles.card}>
                            <Text variant="subtitle">Prevenciones</Text>
                            <Text color="notselected">
                                Sin alertas registradas para este cultivo.
                            </Text>
                        </View>

                        {/* Edición limitada a tipo y etapa; lote, fecha y ubicación son inmutables. */}
                        <Button
                            title="Editar Información"
                            fullWidth
                            onPress={() =>
                                navigate(
                                    `${ROUTES.farmerCrops}/${crop.id}/editar`
                                )
                            }
                        />
                        <Button
                            title="Historial de diagnósticos"
                            variant="outline"
                            fullWidth
                            onPress={() =>
                                navigate(
                                    `${ROUTES.farmerCrops}/${crop.id}/historial`
                                )
                            }
                        />
                    </View>
                </View>
            ) : null}
        </FarmerLayout>
    );
}
