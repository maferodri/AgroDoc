/**
 * Documento: pantalla de inicio de sesión web (HU1.1).
 * Usa el organismo LoginForm y la lógica de `@agrodoc/features`; la página solo
 * compone el fondo, el ancho de la tarjeta y los enlaces de navegación.
 */
import { useMemo } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useNavigate } from 'react-router-dom';
import { useLoginForm } from '@agrodoc/features';
import {
    Icon,
    LOGIN_BACKGROUND,
    LoginForm,
    Text,
    useTheme,
} from '@agrodoc/ui';
import { ROUTES } from '../../router/routes';
import { getStyles } from './Login.styles';

export default function Login() {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const navigate = useNavigate();

    // El store guarda la sesión y el router redirige al lobby del rol.
    const { email, password, errors, error, loading, setEmail, setPassword, submit } =
        useLoginForm();

    return (
        <View style={styles.root}>
            <Image
                source={LOGIN_BACKGROUND}
                style={styles.background}
                resizeMode="cover"
                accessible={false}
            />
            {/* Regreso a la landing pública, anclado arriba a la izquierda. */}
            <Pressable
                accessibilityRole="button"
                accessibilityLabel="Volver al inicio"
                onPress={() => navigate(ROUTES.landing)}
                style={({ pressed }) => [
                    styles.backButton,
                    pressed && styles.backPressed,
                ]}
            >
                <Icon
                    name="chevronLeft"
                    size={theme.typography.fontSize.lg}
                    color={theme.colors.primary}
                />
                <Text variant="label" color="primary">
                    Volver al inicio
                </Text>
            </Pressable>
            <View style={styles.content} dataSet={{ authEnter: true }}>
                <LoginForm
                    variant="web"
                    email={email}
                    password={password}
                    onChangeEmail={setEmail}
                    onChangePassword={setPassword}
                    onSubmit={submit}
                    emailError={errors.email}
                    passwordError={errors.password}
                    error={error}
                    loading={loading}
                    showFooter={false}
                    onForgotPassword={() => navigate(ROUTES.recoverPassword)}
                    onRegister={() => navigate(ROUTES.register)}
                />
            </View>
        </View>
    );
}
