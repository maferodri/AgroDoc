/**
 * Documento: landing pública de AgroDoc (exclusiva de la web).
 * Sigue el brief del brochure y la dirección de arte del skill design-taste-frontend:
 * una sección por pantalla, bordes alineados, fotografía real del campo, la
 * interfaz real de la app (componentes de @agrodoc/ui) y copia llana en español.
 * Solo compone componentes de @agrodoc/ui y estilos con tokens.
 */
import { useMemo, useRef, useState } from 'react';
import {
    Image,
    Pressable,
    ScrollView,
    View,
    useWindowDimensions,
} from 'react-native';
import { useNavigate } from 'react-router-dom';
import {
    AGRODOC_LOGO,
    Badge,
    Button,
    Callout,
    ConfidenceBar,
    Icon,
    Text,
    useTheme,
} from '@agrodoc/ui';
import { ROUTES } from '../../router/routes';
import leafProblem from '../../assets/landing/leaf-problem.webp';
import leavesDark from '../../assets/landing/leaves-dark.webp';
import photoCapture from '../../assets/landing/photo-capture.webp';
import photoField from '../../assets/landing/photo-field.webp';
import { getStyles } from './Landing.styles';

/** Tres pasos del producto; el orden es el contenido, por eso van numerados. */
const STEPS = [
    {
        icon: 'camera',
        title: 'Toma la foto',
        description: 'Enfoca la hoja o la planta afectada desde la app.',
    },
    {
        icon: 'sparkle',
        title: 'Recibe el diagnóstico',
        description:
            'La IA reconoce la plaga o la deficiencia y muestra su nivel de confianza.',
    },
    {
        icon: 'checkCircle',
        title: 'Aplica el tratamiento',
        description:
            'Sigue el plan recomendado y guarda el caso en el historial del cultivo.',
    },
];

/** Plan de tratamiento que acompaña a un diagnóstico. */
const TREATMENT = [
    'Retira las hojas afectadas.',
    'Aplica el fungicida indicado.',
    'Revisa el cultivo en una semana.',
];

/** Consultas de ejemplo de la bandeja; datos de la interfaz, no de clientes. */
const CONSULTATIONS = [
    { name: 'Mancha foliar del maíz', value: '92%', variant: 'healthy' },
    { name: 'Roya del café', value: '64%', variant: 'warning' },
    { name: 'Deficiencia de nitrógeno', value: '38%', variant: 'danger' },
];

/** Funciones que complementan el diagnóstico. */
const FEATURES = [
    {
        icon: 'history',
        title: 'Historial de cultivos',
        description: 'Cada diagnóstico queda ligado al cultivo, con su foto y su fecha.',
    },
    {
        icon: 'cloud',
        title: 'Modo sin conexión',
        description: 'Funciona en zonas con baja conectividad de red.',
    },
    {
        icon: 'support',
        title: 'Revisión de un agrónomo',
        description:
            'Cuando la confianza es baja, un agrónomo revisa el caso y responde.',
    },
];

/** Equipo de desarrollo que aparece en el brochure. */
const TEAM = [
    'Alejandro Villanueva',
    'Diego Gálvez',
    'Hogla Cálix',
    'María Rodríguez',
];

/** Enlace del header con subrayado al pasar el puntero. */
function NavLink({ label, onPress, styles }) {
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="link"
            accessibilityLabel={label}
            style={({ hovered }) => [
                styles.navLink,
                hovered && styles.navLinkHover,
            ]}
        >
            <Text variant="label" color="text">
                {label}
            </Text>
        </Pressable>
    );
}

/**
 * Ventana con la interfaz real del diagnóstico: foto del cultivo, nombre del
 * patógeno y confianza. Es el mismo lenguaje visual de la app, no un mockup.
 */
function DiagnosisWindow({ styles }) {
    return (
        <View style={styles.window}>
            <View style={styles.windowBar}>
                <View style={styles.windowDots}>
                    <View style={styles.windowDot} />
                    <View style={styles.windowDot} />
                    <View style={styles.windowDot} />
                </View>
                <Text variant="caption" color="special">
                    AgroDoc · Resultado del diagnóstico
                </Text>
            </View>
            <View style={styles.windowBody}>
                <Image
                    source={{ uri: leafProblem }}
                    style={styles.windowPhoto}
                    resizeMode="cover"
                    accessibilityLabel="Hoja de cultivo con manchas por plaga"
                />
                <View style={styles.windowContent}>
                    <Text variant="caption" color="special">
                        RESULTADO
                    </Text>
                    <Text style={styles.windowTitle}>Mancha foliar del maíz</Text>
                    <ConfidenceBar value={91.6} showHint={false} />
                </View>
            </View>
        </View>
    );
}

/**
 * Ventana con la bandeja real de consultas: la lista a la izquierda y la
 * consulta abierta a la derecha, con su confianza y su plan de tratamiento.
 * En móvil se oculta la lista porque la pantalla solo muestra el detalle.
 */
function ConsultationsWindow({ styles, isMobile }) {
    return (
        <View style={styles.consultWindow}>
            <View style={styles.windowBar}>
                <View style={styles.windowDots}>
                    <View style={styles.windowDot} />
                    <View style={styles.windowDot} />
                    <View style={styles.windowDot} />
                </View>
                <Text variant="caption" color="special">
                    AgroDoc · Bandeja de consultas
                </Text>
            </View>
            <View style={styles.consultBody}>
                {!isMobile && (
                    <View style={styles.consultList}>
                        {CONSULTATIONS.map((consultation) => (
                            <View key={consultation.name} style={styles.consultRow}>
                                <Text variant="body" color="text" style={styles.consultName}>
                                    {consultation.name}
                                </Text>
                                <Badge variant={consultation.variant}>
                                    {consultation.value}
                                </Badge>
                            </View>
                        ))}
                    </View>
                )}
                <View style={styles.consultDetail}>
                    <Text variant="caption" color="special">
                        CONSULTA ABIERTA
                    </Text>
                    <Text style={styles.windowTitle}>Mancha foliar del maíz</Text>
                    <ConfidenceBar value={91.6} showHint={false} />
                    <Text variant="label" color="special">
                        PLAN DE TRATAMIENTO
                    </Text>
                    {TREATMENT.map((item, index) => (
                        <View key={item} style={styles.treatmentRow}>
                            <View style={styles.stepNumber}>
                                <Text variant="caption" color="textOnPrimary">
                                    {index + 1}
                                </Text>
                            </View>
                            <Text variant="body" style={styles.treatmentText}>
                                {item}
                            </Text>
                        </View>
                    ))}
                    {!isMobile && (
                        <Callout
                            style={styles.consultNote}
                            message="Con confianza baja, el caso se deriva a un agrónomo."
                        />
                    )}
                </View>
            </View>
        </View>
    );
}

export default function Landing() {
    const theme = useTheme();
    const { width } = useWindowDimensions();
    const isMobile = width < 768;
    const styles = useMemo(() => getStyles(theme, isMobile), [theme, isMobile]);
    const navigate = useNavigate();

    const contentRef = useRef(null);
    const stepsRef = useRef(null);
    const featuresRef = useRef(null);

    // Punto de luz que sigue al puntero sobre el héroe (momento del skill).
    const [pointer, setPointer] = useState(null);

    /** Lleva a una sección; es el único destino de los enlaces internos. */
    const scrollTo = (ref) => {
        ref.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    };

    // Único destino de los llamados a la acción: el login público.
    const goToLogin = () => navigate(ROUTES.login);
    const goToRegister = () => navigate(ROUTES.register);

    return (
        <ScrollView style={styles.root} contentContainerStyle={styles.scroll}>
            <Pressable
                accessibilityRole="link"
                onPress={() => scrollTo(contentRef)}
                style={({ focused }) => [
                    styles.skipLink,
                    focused && styles.skipLinkFocused,
                ]}
            >
                <Text variant="label" color="primary">
                    Saltar al contenido
                </Text>
            </Pressable>

            <View style={styles.nav}>
                <View style={styles.navWrap}>
                    <View style={styles.brandRow}>
                        <Image
                            source={AGRODOC_LOGO}
                            style={styles.logo}
                            resizeMode="contain"
                            accessible={false}
                        />
                        <Text style={styles.brandName}>AGRODOC</Text>
                    </View>
                    {!isMobile && (
                        <View style={styles.navLinks}>
                            <NavLink
                                label="Cómo funciona"
                                onPress={() => scrollTo(stepsRef)}
                                styles={styles}
                            />
                            <NavLink
                                label="Funciones"
                                onPress={() => scrollTo(featuresRef)}
                                styles={styles}
                            />
                        </View>
                    )}
                    <View style={styles.navActions}>
                        {!isMobile && (
                            <Button
                                title="Registrarse"
                                variant="outline"
                                onPress={goToRegister}
                            />
                        )}
                        <Button title="Iniciar sesión" onPress={goToLogin} />
                    </View>
                </View>
            </View>

            <View
                style={styles.hero}
                onPointerMove={
                    isMobile
                        ? undefined
                        : (event) =>
                              setPointer({
                                  x: event.nativeEvent.pageX,
                                  y: event.nativeEvent.pageY,
                              })
                }
                onPointerLeave={isMobile ? undefined : () => setPointer(null)}
            >
                {pointer && (
                    <View
                        pointerEvents="none"
                        style={[
                            styles.spotlight,
                            {
                                left: pointer.x - 300,
                                top: pointer.y - 300,
                            },
                        ]}
                    />
                )}
                {/* data-landing-enter dispara la entrada del héroe una sola vez (index.css). */}
                <View style={styles.heroText} dataSet={{ landingEnter: true }}>
                    <View style={styles.pill}>
                        <Text variant="label" color="primary">
                            IA para el campo
                        </Text>
                    </View>
                    <Text
                        style={styles.heroTitle}
                        accessibilityRole="header"
                        aria-level={1}
                    >
                        Diagnóstico de plagas para tu cultivo
                    </Text>
                    <Text style={styles.heroLead}>
                        Con una foto de la hoja afectada, AgroDoc dice qué plaga es
                        y qué tratamiento aplicar. Hasta el 40% de las cosechas
                        mundiales se pierde por plagas y enfermedades.
                    </Text>
                    <View style={styles.heroActions}>
                        <Button
                            title="Iniciar sesión"
                            fullWidth={isMobile}
                            onPress={goToLogin}
                        />
                        <Button
                            title="Registrarse"
                            variant="outline"
                            fullWidth={isMobile}
                            onPress={goToRegister}
                        />
                        <Button
                            title="Ver cómo funciona"
                            variant="ghost"
                            fullWidth={isMobile}
                            onPress={() => scrollTo(stepsRef)}
                        />
                    </View>
                </View>

                <View style={styles.heroWindow}>
                    <DiagnosisWindow styles={styles} />
                    {!isMobile && (
                        <View style={styles.windowFade} pointerEvents="none" />
                    )}
                </View>
            </View>

            <View ref={contentRef} style={styles.section}>
                <View style={styles.wrap}>
                    <View style={styles.split}>
                        <View style={styles.splitText}>
                            <Text style={styles.h2} accessibilityRole="header" aria-level={2}>El reto en el campo</Text>
                            <Text style={styles.lead}>
                                Un diagnóstico tardío cuesta la cosecha. Los métodos
                                tradicionales son lentos, caros y dependen de un
                                experto que no siempre está cerca.
                            </Text>
                            <View style={styles.fact}>
                                <Text style={styles.stat}>40%</Text>
                                <Text variant="body" color="special" style={styles.factText}>
                                    de las cosechas mundiales se pierden por plagas y
                                    enfermedades.
                                </Text>
                            </View>
                        </View>
                        <View style={styles.photoFrame}>
                            <Image
                                source={{ uri: photoField }}
                                style={styles.photo}
                                resizeMode="cover"
                                accessibilityLabel="Agricultor revisando su cultivo en el campo"
                            />
                        </View>
                    </View>
                </View>
            </View>

            <View ref={stepsRef} style={styles.band}>
                <View style={styles.wrap}>
                    <Text style={styles.h2} accessibilityRole="header" aria-level={2}>De la foto al tratamiento</Text>
                    <Text style={styles.lead}>
                        Tres pasos, sin buscar a un experto ni esperar un correo.
                    </Text>
                    <View style={styles.stepGrid}>
                        {STEPS.map((step, index) => (
                            <View key={step.title} style={styles.stepCard}>
                                <View style={styles.stepHead}>
                                    <View style={styles.stepNumber}>
                                        <Text variant="label" color="textOnPrimary">
                                            {index + 1}
                                        </Text>
                                    </View>
                                    <Icon name={step.icon} color={theme.colors.primary} />
                                </View>
                                <Text variant="subtitle">{step.title}</Text>
                                <Text variant="body" color="special">
                                    {step.description}
                                </Text>
                            </View>
                        ))}
                    </View>
                    {!isMobile && (
                        <Image
                            source={{ uri: photoCapture }}
                            style={styles.strip}
                            resizeMode="cover"
                            accessibilityLabel="Manos sosteniendo un teléfono con la app junto a las plantas"
                        />
                    )}
                </View>
            </View>

            <View style={styles.section}>
                <View style={styles.wrap}>
                    <Text style={styles.h2} accessibilityRole="header" aria-level={2}>La consulta, en detalle</Text>
                    <Text style={styles.lead}>
                        El agrónomo ve la foto, el diagnóstico y su confianza en una
                        sola pantalla, y responde con el tratamiento.
                    </Text>
                    <ConsultationsWindow styles={styles} isMobile={isMobile} />
                </View>
            </View>

            <View ref={featuresRef} style={styles.darkBand}>
                <Image
                    source={{ uri: leavesDark }}
                    style={styles.darkBackground}
                    resizeMode="cover"
                    accessible={false}
                />
                <View style={styles.darkOverlay} />
                <View style={styles.wrap}>
                    <Text
                        style={[styles.h2, styles.onDark]}
                        accessibilityRole="header"
                        aria-level={2}
                    >
                        Lo que queda registrado
                    </Text>
                    <View style={styles.featureGrid}>
                        {FEATURES.map((feature) => (
                            <View key={feature.title} style={styles.feature}>
                                <Icon
                                    name={feature.icon}
                                    size={32}
                                    color={theme.colors.textOnPrimary}
                                />
                                <Text variant="subtitle" color="textOnPrimary">
                                    {feature.title}
                                </Text>
                                <Text variant="body" color="secondary">
                                    {feature.description}
                                </Text>
                            </View>
                        ))}
                    </View>
                </View>
            </View>

            <View style={styles.closing}>
                <View style={[styles.wrap, styles.closingWrap]}>
                    <View style={styles.closeBlock}>
                        <Text
                            style={styles.closeTitle}
                            accessibilityRole="header"
                            aria-level={2}
                        >
                            Tu cultivo no puede esperar
                        </Text>
                        <Text style={styles.lead}>
                            La primera foto toma un minuto.
                        </Text>
                        <Button
                            title="Iniciar sesión"
                            fullWidth={isMobile}
                            onPress={goToLogin}
                        />
                    </View>
                    <View style={styles.footer}>
                        <View style={styles.brandRow}>
                            <Image
                                source={AGRODOC_LOGO}
                                style={styles.logo}
                                resizeMode="contain"
                                accessible={false}
                            />
                            <Text style={styles.brandName}>AGRODOC</Text>
                        </View>
                        <Text variant="caption" color="special">
                            Equipo de desarrollo: {TEAM.join(' · ')}
                        </Text>
                        <Text variant="caption" color="special">
                            © 2026 AgroDoc
                        </Text>
                    </View>
                </View>
            </View>
        </ScrollView>
    );
}
