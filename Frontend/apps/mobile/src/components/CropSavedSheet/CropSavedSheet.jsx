/**
 * Documento: hoja de éxito del cultivo (móvil).
 * Reutilizada por el alta y la edición para confirmar el guardado con el mismo
 * diseño de hoja inferior. Solo recibe datos por props.
 */
import { useMemo } from 'react';
import { Modal, View } from 'react-native';
import { Button, Icon, Text, useTheme } from '@agrodoc/ui';
import { getStyles } from './CropSavedSheet.styles';

/**
 * @param {boolean} visible Controla la apertura.
 * @param {string} [title] Título de la confirmación.
 * @param {() => void} onOpenCrops Vuelve a «Mis Cultivos».
 * @param {(crop: object) => void} onOpenDetail Abre el detalle del cultivo.
 */
export function CropSavedSheet({
    visible,
    title = 'Cultivo Guardado',
    onOpenCrops,
    onOpenDetail,
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onOpenCrops}
        >
            <View style={styles.backdrop}>
                <View style={styles.sheet}>
                    <View style={styles.sheetIcon}>
                        <Icon
                            name="check"
                            size={theme.typography.fontSize.xxl}
                            color={theme.colors.textOnPrimary}
                        />
                    </View>
                    <Text variant="title" color="primary" align="center">
                        {title}
                    </Text>
                    <Button
                        title="Mis Cultivos"
                        fullWidth
                        onPress={onOpenCrops}
                    />
                    <Button
                        title="Ver Detalles Del Cultivo"
                        variant="outline"
                        fullWidth
                        onPress={onOpenDetail}
                    />
                </View>
            </View>
        </Modal>
    );
}
