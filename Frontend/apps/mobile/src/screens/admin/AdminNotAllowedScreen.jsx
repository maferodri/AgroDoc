/**
 * Documento: bloqueo del panel admin en móvil.
 * El rol administrador solo opera en la web. La pantalla saluda al usuario,
 * le explica que debe entrar desde la web y le permite volver al inicio.
 */
import { useMemo } from 'react';
import { Image, View } from 'react-native';
import { useAuth, LogoutButton } from '@agrodoc/features';
import { AGRODOC_LOGO, Text, useTheme } from '@agrodoc/ui';
import { FadeView } from '../../components/FadeView/FadeView';
import { getStyles } from './AdminNotAllowedScreen.styles';

export default function AdminNotAllowedScreen() {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const { user } = useAuth();
    const name = user?.full_name ?? 'Administrador';

    return (
        <FadeView>
            <View testID="admin-mobile-blocked" style={styles.container}>
                <Image
                    source={AGRODOC_LOGO}
                    style={styles.logo}
                    resizeMode="contain"
                    accessibilityLabel="Logotipo de AgroDoc"
                />

                <View style={styles.copy}>
                    <Text variant="title" align="center">
                        ¡Hola, {name}!
                    </Text>
                    <Text variant="body" color="notselected" align="center">
                        Para administrar AgroDoc y sus usuarios ingresa con tus
                        credenciales desde nuestra vista web.
                    </Text>
                </View>

                <View style={styles.actions}>
                    <LogoutButton label="Volver al inicio" variant="primary" />
                </View>
            </View>
        </FadeView>
    );
}
