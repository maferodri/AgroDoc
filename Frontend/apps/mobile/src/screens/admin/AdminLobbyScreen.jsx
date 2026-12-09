/**
 * Documento: lobby del administrador (móvil).
 * Vista temporal que confirma el rol; el panel de administración es web.
 */
import { View } from 'react-native';
import { Text, useTheme } from '@agrodoc/ui';
import { FadeView } from '../../components/FadeView/FadeView';

export default function AdminLobbyScreen() {
    const theme = useTheme();

    return (
        <FadeView>
            <View
                style={{
                    flex: 1,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: theme.colors.surface,
                }}
            >
                <Text variant="title">Admin Lobby</Text>
            </View>
        </FadeView>
    );
}
