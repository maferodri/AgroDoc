/**
 * Documento: diálogo de éxito del cultivo (web).
 * Reutilizado por el alta y la edición para confirmar el guardado con el mismo
 * diseño. Solo recibe datos por props: no conoce la API.
 */
import { useMemo } from 'react';
import { Modal, View } from 'react-native';
import { Button, Icon, Text, useTheme } from '@agrodoc/ui';
import { formatCropDate } from '@agrodoc/features';
import { getStyles } from './CropSavedDialog.styles';

/**
 * @param {boolean} visible Controla la apertura.
 * @param {object|null} crop Cultivo guardado.
 * @param {string|null} [typeName] Nombre del tipo elegido.
 * @param {string} [title] Título de la confirmación.
 * @param {string} [message] Texto secundario.
 * @param {() => void} onOpenCrops Vuelve a «Mis Cultivos».
 * @param {(crop: object) => void} onOpenDetail Abre el detalle del cultivo.
 */
export function CropSavedDialog({
    visible,
    crop,
    typeName,
    title = 'Cultivo Guardado',
    message = 'El lote ha sido registrado correctamente',
    onOpenCrops,
    onOpenDetail,
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onOpenCrops}
        >
            <View style={styles.backdrop}>
                <View
                    testID="crop-saved-dialog"
                    accessibilityViewIsModal
                    style={styles.dialog}
                >
                    {crop ? (
                        <>
                            <View style={styles.successIcon}>
                                <Icon
                                    name="check"
                                    size={theme.typography.fontSize.xxl}
                                    color={theme.colors.textOnPrimary}
                                />
                            </View>

                            <Text variant="title" color="primary" align="center">
                                {title}
                            </Text>
                            <Text color="notselected" align="center">
                                {message}
                            </Text>

                            <View style={styles.ticket}>
                                <Text variant="label" color="notselected">
                                    ID DEL CULTIVO
                                </Text>
                                <Text variant="subtitle">
                                    #{crop.id.slice(0, 8).toUpperCase()}
                                </Text>

                                <View style={styles.divider} />

                                <Text variant="label" color="notselected">
                                    NOMBRE DEL LOTE
                                </Text>
                                <Text variant="subtitle">{crop.name}</Text>

                                <View style={styles.summary}>
                                    <View style={styles.summaryItem}>
                                        <Text
                                            variant="label"
                                            color="notselected"
                                        >
                                            FECHA DE SIEMBRA
                                        </Text>
                                        <Text>
                                            {crop.planted_on
                                                ? formatCropDate(
                                                      crop.planted_on
                                                  )
                                                : 'Sin fecha'}
                                        </Text>
                                    </View>
                                    <View style={styles.summaryItem}>
                                        <Text
                                            variant="label"
                                            color="notselected"
                                        >
                                            TIPO DE CULTIVO
                                        </Text>
                                        <Text>{typeName ?? 'Sin tipo'}</Text>
                                    </View>
                                </View>
                            </View>

                            <View style={styles.dialogActions}>
                                <Button
                                    title="Mis Cultivos"
                                    onPress={onOpenCrops}
                                />
                                <Button
                                    title="Ver Detalles Del Cultivo"
                                    variant="outline"
                                    onPress={() => onOpenDetail(crop)}
                                />
                            </View>
                        </>
                    ) : null}
                </View>
            </View>
        </Modal>
    );
}
