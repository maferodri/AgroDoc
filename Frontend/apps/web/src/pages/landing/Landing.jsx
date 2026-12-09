/**
 * Documento: landing pública de AgroDoc (exclusiva de la web).
 * Presenta el producto en el orden en que un agricultor lo entiende:
 * problema, cómo funciona, consulta con el agrónomo, funciones, cultivos y demo.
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
            'La IA reconoce la plaga o la deficiencia y muestra qué tan segura está.',
    },
    {
        icon: 'agronomist',
        title: 'Habla con un agrónomo',
        description:
            'Si la confianza es baja, un agrónomo revisa tu foto y te responde.',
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
        icon: 'camera',
        title: 'Diagnóstico con una foto',
        description:
            'No necesitas equipo especial: basta la cámara del teléfono.',
    },
    {
        icon: 'checkCircle',
        title: 'Tratamiento claro',
        description:
            'Cada resultado incluye pasos sencillos para atender el problema.',
    },
    {
        icon: 'history',
        title: 'Historial por cultivo',
        description:
            'Cada diagnóstico queda guardado con su foto, su fecha y su resultado.',
    },
    {
        icon: 'cloud',
        title: 'Funciona sin conexión',
        description:
            'Puedes revisar tus cultivos en zonas donde la señal es débil.',
    },
    {
        icon: 'support',
        title: 'Revisión de un agrónomo',
        description:
            'Cuando la confianza es baja, una persona revisa el caso y responde.',
    },
    {
        icon: 'leaf',
        title: 'Varios cultivos y lotes',
        description:
            'Organiza tus parcelas y lleva el control de cada una por separado.',
    },
];

/** Cultivos disponibles y un ejemplo de diagnóstico para la demo. */
const CROPS = [
    {
        id: 'cafe',
        name: 'Café',
        description: 'Roya, broca y manchas en la hoja.',
        issues: ['Roya del café', 'Broca del grano', 'Mancha de hierro'],
        accent: 'success',
        demo: {
            pest: 'Roya del café',
            confidence: 91,
            note: 'Confianza alta. El plan de tratamiento aparece al instante.',
        },
    },
    {
        id: 'maiz',
        name: 'Maíz',
        description: 'Manchas foliares, gusano cogollero y falta de nutrientes.',
        issues: ['Mancha foliar', 'Gusano cogollero', 'Deficiencia de nitrógeno'],
        accent: 'info',
        demo: {
            pest: 'Mancha foliar del maíz',
            confidence: 68,
            note: 'Confianza media. Revisa las hojas nuevas y consulta si avanza.',
        },
    },
    {
        id: 'frijol',
        name: 'Frijol',
        description: 'Mosaico dorado, antracnosis y roya.',
        issues: ['Mosaico dorado', 'Antracnosis', 'Roya del frijol'],
        accent: 'neutral',
        demo: {
            pest: 'Mosaico dorado del frijol',
            confidence: 42,
            note: 'Confianza baja. El caso pasa a un agrónomo para que lo revise.',
        },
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

/** Enlace del pie de página, con el mismo lenguaje que el header. */
function FooterLink({ label, onPress, styles }) {
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="link"
            accessibilityLabel={label}
            style={({ hovered }) => [
                styles.footerLink,
                hovered && styles.footerLinkHover,
            ]}
        >
            <Text variant="body" color="special">
                {label}
            </Text>
        </Pressable>
    );
}

/** Encabezado común de sección: etiqueta, titular y entrada. */
function SectionHeading({
    eyebrow,
    title,
    lead,
    styles,
    align = 'left',
    onDark = false,
}) {
    return (
        <View
            style={[
                styles.sectionHead,
                align === 'center' && styles.sectionHeadCenter,
            ]}
        >
            <Text
                variant="label"
                color={onDark ? 'textOnPrimary' : 'primary'}
            >
                {eyebrow}
            </Text>
            <Text
                style={[styles.h2, onDark && styles.onDark]}
                align={align}
                accessibilityRole="header"
                aria-level={2}
            >
                {title}
            </Text>
            {lead ? (
                <Text
                    style={[styles.lead, onDark && styles.onDarkLead]}
                    align={align}
                >
                    {lead}
                </Text>
            ) : null}
        </View>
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
                                <Text
                                    variant="body"
                                    color="text"
                                    style={styles.consultName}
                                >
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

/** Resultado de ejemplo que cambia según el cultivo elegido en la demo. */
function DemoWindow({ crop, styles, isMobile }) {
    const confidence = crop.demo.confidence;
    const badgeVariant =
        confidence >= 80 ? 'healthy' : confidence >= 60 ? 'warning' : 'danger';

    return (
        <View style={styles.demoWindow}>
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
            <View style={styles.demoBody}>
                <Image
                    source={{ uri: leafProblem }}
                    style={styles.demoPhoto}
                    resizeMode="cover"
                    accessibilityLabel={`Foto de ejemplo de una hoja de ${crop.name}`}
                />
                <View style={styles.demoContent}>
                    <View style={styles.demoBadgeRow}>
                        <Text variant="caption" color="special">
                            RESULTADO
                        </Text>
                        <View style={styles.demoCropTag}>
                            <Text variant="caption" color="primary">
                                {crop.name}
                            </Text>
                        </View>
                    </View>
                    <Text style={styles.windowTitle}>{crop.demo.pest}</Text>
                    <ConfidenceBar value={confidence} showHint={false} />
                    <Badge variant={badgeVariant}>
                        {confidence >= 60
                            ? 'Diagnóstico automático'
                            : 'Revisión de agrónomo'}
                    </Badge>
                    <Text variant="body" color="special">
                        {crop.demo.note}
                    </Text>
                    {!isMobile && confidence < 60 ? (
                        <Callout message="Este caso se enviaría a un agrónomo para revisión." />
                    ) : null}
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
    const cropsRef = useRef(null);
    const demoRef = useRef(null);

    // Punto de luz que sigue al puntero sobre el héroe.
    const [pointer, setPointer] = useState(null);
    // Cultivo seleccionado en la demo interactiva.
    const [activeCropId, setActiveCropId] = useState(CROPS[0].id);

    const activeCrop =
        CROPS.find((crop) => crop.id === activeCropId) ?? CROPS[0];

    /** Lleva a una sección; es el único destino de los enlaces internos. */
    const scrollTo = (ref) => {
        ref.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    };

    // Destinos de los llamados a la acción.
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
                    <Pressable
                        accessibilityRole="link"
                        accessibilityLabel="AgroDoc, ir al inicio"
                        onPress={() => scrollTo(contentRef)}
                        style={styles.brandRow}
                    >
                        <Image
                            source={AGRODOC_LOGO}
                            style={styles.logo}
                            resizeMode="contain"
                            accessible={false}
                        />
                        <Text style={styles.brandName}>AGRODOC</Text>
                    </Pressable>
                    {!isMobile && (
                        <View style={styles.navLinks}>
                            <NavLink
                                label="Cómo funciona"
                                onPress={() => scrollTo(stepsRef)}
                                styles={styles}
                            />
                            <NavLink
                                label="Cultivos"
                                onPress={() => scrollTo(cropsRef)}
                                styles={styles}
                            />
                            <NavLink
                                label="Funciones"
                                onPress={() => scrollTo(featuresRef)}
                                styles={styles}
                            />
                            <NavLink
                                label="Demo"
                                onPress={() => scrollTo(demoRef)}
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
                <View style={styles.heroWrap}>
                    {/* data-landing-enter dispara la entrada del héroe una sola vez (index.css). */}
                    <View style={styles.heroText} dataSet={{ landingEnter: true }}>
                        <View style={styles.pill}>
                            <Text variant="label" color="primary">
                                Hecho para el campo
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
                            Toma una foto de la hoja. En segundos sabrás qué tiene
                            tu café, maíz o frijol y qué hacer. Si la respuesta no
                            es segura, un agrónomo la revisa.
                        </Text>
                        <View style={styles.heroActions}>
                            <Button
                                title="Crear cuenta gratis"
                                fullWidth={isMobile}
                                onPress={goToRegister}
                            />
                            <Button
                                title="Iniciar sesión"
                                variant="outline"
                                fullWidth={isMobile}
                                onPress={goToLogin}
                            />
                            <Button
                                title="Ver cómo funciona"
                                variant="ghost"
                                fullWidth={isMobile}
                                onPress={() => scrollTo(stepsRef)}
                            />
                        </View>
                        <View style={styles.trustRow}>
                            <View style={styles.trustItem}>
                                <Icon
                                    name="checkCircle"
                                    size={18}
                                    color={theme.colors.primary}
                                />
                                <Text variant="caption" color="special">
                                    Café · Maíz · Frijol
                                </Text>
                            </View>
                            <View style={styles.trustItem}>
                                <Icon
                                    name="cloud"
                                    size={18}
                                    color={theme.colors.primary}
                                />
                                <Text variant="caption" color="special">
                                    Funciona sin conexión
                                </Text>
                            </View>
                            <View style={styles.trustItem}>
                                <Icon
                                    name="support"
                                    size={18}
                                    color={theme.colors.primary}
                                />
                                <Text variant="caption" color="special">
                                    Con apoyo de agrónomos
                                </Text>
                            </View>
                        </View>
                    </View>

                    <View style={styles.heroVisual}>
                        <DiagnosisWindow styles={styles} />
                        <View style={styles.heroNote}>
                            <Icon
                                name="support"
                                size={22}
                                color={theme.colors.primary}
                            />
                            <Text
                                variant="caption"
                                color="special"
                                style={styles.heroNoteText}
                            >
                                Si la confianza es baja, un agrónomo revisa tu
                                caso y te responde.
                            </Text>
                        </View>
                    </View>
                </View>
            </View>

            <View ref={contentRef} style={styles.section}>
                <View style={styles.wrap}>
                    <View style={styles.split}>
                        <View style={styles.splitText}>
                            <SectionHeading
                                eyebrow="El reto en el campo"
                                title="Un diagnóstico tarde cuesta la cosecha"
                                lead="Los métodos tradicionales son lentos, caros y dependen de un experto que no siempre está cerca."
                                styles={styles}
                            />
                            <View style={styles.fact}>
                                <Text style={styles.stat}>40%</Text>
                                <Text
                                    variant="body"
                                    color="special"
                                    style={styles.factText}
                                >
                                    de las cosechas mundiales se pierden por plagas
                                    y enfermedades.
                                </Text>
                            </View>
                            <View style={styles.checkList}>
                                <View style={styles.checkRow}>
                                    <Icon
                                        name="check"
                                        size={18}
                                        color={theme.colors.success}
                                    />
                                    <Text
                                        variant="body"
                                        color="special"
                                        style={styles.checkText}
                                    >
                                        Una foto es más rápida que esperar a un
                                        experto.
                                    </Text>
                                </View>
                                <View style={styles.checkRow}>
                                    <Icon
                                        name="check"
                                        size={18}
                                        color={theme.colors.success}
                                    />
                                    <Text
                                        variant="body"
                                        color="special"
                                        style={styles.checkText}
                                    >
                                        El resultado queda guardado con el cultivo.
                                    </Text>
                                </View>
                                <View style={styles.checkRow}>
                                    <Icon
                                        name="check"
                                        size={18}
                                        color={theme.colors.success}
                                    />
                                    <Text
                                        variant="body"
                                        color="special"
                                        style={styles.checkText}
                                    >
                                        Si hay duda, una persona con experiencia
                                        revisa el caso.
                                    </Text>
                                </View>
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
                    <SectionHeading
                        eyebrow="Cómo funciona"
                        title="De la foto al tratamiento"
                        lead="Tres pasos, sin buscar a un experto ni esperar un correo."
                        styles={styles}
                    />
                    <View style={styles.stepGrid}>
                        {STEPS.map((step, index) => (
                            <View key={step.title} style={styles.stepCard}>
                                <View style={styles.stepHead}>
                                    <View style={styles.stepNumber}>
                                        <Text
                                            variant="label"
                                            color="textOnPrimary"
                                        >
                                            {index + 1}
                                        </Text>
                                    </View>
                                    <View style={styles.stepIconWrap}>
                                        <Icon
                                            name={step.icon}
                                            color={theme.colors.primary}
                                        />
                                    </View>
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
                    <SectionHeading
                        eyebrow="Cuando hace falta"
                        title="Así te ayuda un agrónomo"
                        lead="El agrónomo ve la foto, el diagnóstico y su confianza en una sola pantalla, y responde con el tratamiento."
                        styles={styles}
                    />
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
                    <SectionHeading
                        eyebrow="Funciones"
                        title="Todo lo que necesitas en una sola app"
                        lead="Del primer diagnóstico al historial de cada lote."
                        styles={styles}
                        onDark
                    />
                    <View style={styles.featureGrid}>
                        {FEATURES.map((feature) => (
                            <View key={feature.title} style={styles.feature}>
                                <View style={styles.featureIcon}>
                                    <Icon
                                        name={feature.icon}
                                        size={26}
                                        color={theme.colors.textOnPrimary}
                                    />
                                </View>
                                <Text variant="subtitle" color="textOnPrimary">
                                    {feature.title}
                                </Text>
                                <Text variant="body" style={styles.onDarkBody}>
                                    {feature.description}
                                </Text>
                            </View>
                        ))}
                    </View>
                </View>
            </View>

            <View ref={cropsRef} style={styles.section}>
                <View style={styles.wrap}>
                    <SectionHeading
                        eyebrow="Cultivos soportados"
                        title="Pensado para lo que siembras"
                        lead="Empezamos con los tres cultivos más importantes de la región. Cada vez sumamos más."
                        styles={styles}
                    />
                    <View style={styles.cropGrid}>
                        {CROPS.map((crop) => (
                            <View key={crop.id} style={styles.cropCard}>
                                <View
                                    style={[
                                        styles.cropAccent,
                                        crop.accent === 'success' &&
                                            styles.cropAccentSuccess,
                                        crop.accent === 'info' &&
                                            styles.cropAccentInfo,
                                        crop.accent === 'neutral' &&
                                            styles.cropAccentNeutral,
                                    ]}
                                />
                                <View style={styles.cropBody}>
                                    <Text variant="label" color="special">
                                        CULTIVO
                                    </Text>
                                    <Text style={styles.cropName}>
                                        {crop.name}
                                    </Text>
                                    <Text variant="body" color="special">
                                        {crop.description}
                                    </Text>
                                    <View style={styles.cropIssues}>
                                        {crop.issues.map((issue) => (
                                            <View
                                                key={issue}
                                                style={styles.cropIssue}
                                            >
                                                <View
                                                    style={styles.cropIssueDot}
                                                />
                                                <Text
                                                    variant="caption"
                                                    color="special"
                                                >
                                                    {issue}
                                                </Text>
                                            </View>
                                        ))}
                                    </View>
                                </View>
                            </View>
                        ))}
                    </View>
                    <Text variant="body" color="special">
                        ¿Tu cultivo no aparece? La lista crece con las
                        necesidades del campo.
                    </Text>
                </View>
            </View>

            <View ref={demoRef} style={styles.band}>
                <View style={styles.wrap}>
                    <View style={styles.demoWrap}>
                        <View style={styles.demoText}>
                            <SectionHeading
                                eyebrow="Prueba la demo"
                                title="Mira un diagnóstico de ejemplo"
                                lead="Escoge un cultivo y observa cómo se ve un resultado. No necesitas cuenta para probarlo."
                                styles={styles}
                            />
                            <View
                                style={styles.demoTabs}
                                accessibilityRole="tablist"
                            >
                                {CROPS.map((crop) => {
                                    const isActive = crop.id === activeCrop.id;
                                    return (
                                        <Pressable
                                            key={crop.id}
                                            onPress={() =>
                                                setActiveCropId(crop.id)
                                            }
                                            accessibilityRole="tab"
                                            accessibilityLabel={`Ver ejemplo de ${crop.name}`}
                                            accessibilityState={{
                                                selected: isActive,
                                            }}
                                            style={({ hovered }) => [
                                                styles.demoTab,
                                                hovered && styles.demoTabHover,
                                                isActive && styles.demoTabActive,
                                            ]}
                                        >
                                            <Text
                                                variant="label"
                                                color={
                                                    isActive
                                                        ? 'textOnPrimary'
                                                        : 'text'
                                                }
                                            >
                                                {crop.name}
                                            </Text>
                                        </Pressable>
                                    );
                                })}
                            </View>
                            <Text variant="body" color="special">
                                Este ejemplo usa datos de demostración. Para
                                analizar tu propia foto, crea una cuenta gratis.
                            </Text>
                            <View style={styles.demoActions}>
                                <Button
                                    title="Crear cuenta gratis"
                                    fullWidth={isMobile}
                                    onPress={goToRegister}
                                />
                                <Button
                                    title="Iniciar sesión"
                                    variant="outline"
                                    fullWidth={isMobile}
                                    onPress={goToLogin}
                                />
                            </View>
                        </View>
                        <View style={styles.demoVisual}>
                            <DemoWindow
                                crop={activeCrop}
                                styles={styles}
                                isMobile={isMobile}
                            />
                        </View>
                    </View>
                </View>
            </View>

            <View style={styles.closing}>
                <View style={styles.closingWrap}>
                    <View style={styles.closeBlock}>
                        <Text
                            style={styles.closeTitle}
                            accessibilityRole="header"
                            aria-level={2}
                        >
                            Tu cultivo no puede esperar
                        </Text>
                        <Text style={styles.closeLead}>
                            La primera foto toma un minuto. Crea tu cuenta y
                            empieza a cuidar tu cosecha hoy.
                        </Text>
                        <View style={styles.closeActions}>
                            <Button
                                title="Crear cuenta gratis"
                                fullWidth={isMobile}
                                onPress={goToRegister}
                            />
                            <Button
                                title="Iniciar sesión"
                                variant="outline"
                                fullWidth={isMobile}
                                onPress={goToLogin}
                            />
                        </View>
                    </View>
                </View>
            </View>

            <View style={styles.footerBand}>
                <View style={styles.footerGrid}>
                    <View style={styles.footerBrand}>
                        <View style={styles.brandRow}>
                            <Image
                                source={AGRODOC_LOGO}
                                style={styles.logo}
                                resizeMode="contain"
                                accessible={false}
                            />
                            <Text style={styles.brandName}>AGRODOC</Text>
                        </View>
                        <Text
                            variant="body"
                            color="special"
                            style={styles.footerTagline}
                        >
                            Diagnóstico de plagas para café, maíz y frijol.
                            Hecho en Honduras para el campo de Latinoamérica.
                        </Text>
                    </View>
                    <View style={styles.footerColumn}>
                        <Text variant="label" color="text">
                            Explorar
                        </Text>
                        <FooterLink
                            label="Cómo funciona"
                            onPress={() => scrollTo(stepsRef)}
                            styles={styles}
                        />
                        <FooterLink
                            label="Cultivos"
                            onPress={() => scrollTo(cropsRef)}
                            styles={styles}
                        />
                        <FooterLink
                            label="Funciones"
                            onPress={() => scrollTo(featuresRef)}
                            styles={styles}
                        />
                        <FooterLink
                            label="Demo"
                            onPress={() => scrollTo(demoRef)}
                            styles={styles}
                        />
                    </View>
                    <View style={styles.footerColumn}>
                        <Text variant="label" color="text">
                            Cuenta
                        </Text>
                        <FooterLink
                            label="Iniciar sesión"
                            onPress={goToLogin}
                            styles={styles}
                        />
                        <FooterLink
                            label="Crear cuenta"
                            onPress={goToRegister}
                            styles={styles}
                        />
                    </View>
                    <View style={styles.footerColumn}>
                        <Text variant="label" color="text">
                            Equipo
                        </Text>
                        <Text variant="caption" color="special">
                            {TEAM.join(' · ')}
                        </Text>
                        <Text
                            variant="caption"
                            color="special"
                            style={styles.footerTeamNote}
                        >
                            Proyecto AgroDoc
                        </Text>
                    </View>
                </View>
                <View style={styles.footerBottom}>
                    <Text variant="caption" color="special">
                        © 2026 AgroDoc. Todos los derechos reservados.
                    </Text>
                    <Text variant="caption" color="special">
                        Hecho en Honduras para Latinoamérica.
                    </Text>
                </View>
            </View>
        </ScrollView>
    );
}
