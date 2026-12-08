/**
 * Documento: estilos de la landing web.
 * Una sección por pantalla, un solo ancho de lectura (1120) y bordes iguales.
 * Los titulares usan la familia display del tema; espaciados y colores salen
 * de tokens. `isMobile` ajusta tamaño y apilado porque la página es solo web.
 */
import { StyleSheet } from 'react-native';

/** Ancho máximo de lectura, compartido por header, secciones y footer. */
const CONTENT_WIDTH = 1120;

export const getStyles = (
    { colors, spacing, radius, typography, shadow },
    isMobile
) =>
    StyleSheet.create({
        root: {
            flex: 1,
            backgroundColor: colors.surface,
        },
        scroll: {
            flexGrow: 1,
            backgroundColor: colors.surface,
        },

        // Enlace de salto: invisible hasta que el teclado lo enfoca.
        skipLink: {
            position: 'absolute',
            top: -80,
            left: spacing.sm,
            zIndex: 20,
            paddingVertical: spacing.xs,
            paddingHorizontal: spacing.sm,
            borderRadius: radius.button,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
        },
        skipLinkFocused: {
            top: spacing.xs,
        },

        // Barra fija sobre el héroe, sin líneas ni sombras.
        nav: {
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            zIndex: 10,
            height: 72,
            justifyContent: 'center',
            backgroundColor: colors.surface,
        },
        navWrap: {
            width: '100%',
            maxWidth: CONTENT_WIDTH,
            alignSelf: 'center',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.md,
            paddingHorizontal: isMobile ? spacing.screenPadding : spacing.xl,
        },
        navLinks: {
            flexDirection: 'row',
            gap: spacing.xl,
        },
        navActions: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
        },
        navLink: {
            paddingVertical: spacing.xs,
            borderBottomWidth: 1,
            borderBottomColor: 'transparent',
        },
        navLinkHover: {
            borderBottomColor: colors.primary,
        },
        brandRow: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.xs,
        },
        logo: {
            width: 36,
            height: 36,
        },
        brandName: {
            fontFamily: typography.fontFamily.display,
            fontSize: typography.fontSize.lg,
            fontWeight: typography.fontWeight.medium,
            letterSpacing: 1.5,
            color: colors.primary,
        },

        // Luz suave que sigue al puntero, detrás del contenido del héroe.
        spotlight: {
            position: 'absolute',
            width: 600,
            height: 600,
            borderRadius: radius.full,
            backgroundImage: `radial-gradient(circle, ${colors.primary}1f 0%, ${colors.surface}00 65%)`,
        },

        // Héroe: titular centrado y la ventana del producto al pie del primer screen.
        hero: {
            minHeight: '100vh',
            width: '100%',
            alignItems: 'center',
            paddingTop: isMobile ? 96 : 124,
            paddingBottom: spacing.lg,
            overflow: 'hidden',
            backgroundColor: colors.surface,
        },
        heroText: {
            width: '100%',
            maxWidth: 880,
            alignItems: 'center',
            gap: spacing.md,
            paddingHorizontal: spacing.screenPadding,
        },
        pill: {
            paddingVertical: 6,
            paddingHorizontal: spacing.sm,
            borderRadius: radius.full,
            borderWidth: 1,
            borderColor: colors.border,
        },
        heroTitle: {
            fontFamily: typography.fontFamily.display,
            fontSize: isMobile ? 40 : 72,
            lineHeight: isMobile ? 42 : 74,
            fontWeight: typography.fontWeight.regular,
            letterSpacing: isMobile ? -1.2 : -2.4,
            color: colors.text,
            textAlign: 'center',
        },
        heroLead: {
            maxWidth: 620,
            fontSize: isMobile ? 16 : typography.fontSize.lg,
            lineHeight: isMobile ? 24 : 30,
            color: colors.special,
            textAlign: 'center',
        },
        heroActions: {
            flexDirection: isMobile ? 'column' : 'row',
            alignItems: 'center',
            alignSelf: isMobile ? 'stretch' : 'center',
            gap: spacing.sm,
            marginTop: spacing.xs,
        },
        heroWindow: {
            width: '100%',
            maxWidth: CONTENT_WIDTH,
            marginTop: 'auto',
            paddingHorizontal: isMobile ? spacing.screenPadding : spacing.xl,
            paddingTop: spacing.xl,
        },
        window: {
            height: isMobile ? 230 : 240,
            borderRadius: radius.card,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            overflow: 'hidden',
            boxShadow: `${shadow.lg.offsetX}px ${shadow.lg.offsetY}px ${shadow.lg.blur}px ${shadow.lg.spread}px ${shadow.lg.color}`,
        },
        // La ventana se disuelve en el blanco del primer screen.
        windowFade: {
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: '26%',
            backgroundImage: `linear-gradient(to bottom, ${colors.surface}00 0%, ${colors.surface} 100%)`,
        },
        windowBar: {
            height: 44,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            paddingHorizontal: spacing.sm,
            backgroundColor: colors.background,
        },
        windowDots: {
            flexDirection: 'row',
            gap: 6,
        },
        windowDot: {
            width: 10,
            height: 10,
            borderRadius: radius.full,
            backgroundColor: colors.border,
        },
        windowBody: {
            flex: 1,
            flexDirection: 'row',
        },
        windowPhoto: {
            width: isMobile ? '38%' : '42%',
            height: '100%',
        },
        windowContent: {
            flex: 1,
            gap: spacing.xs,
            padding: isMobile ? spacing.sm : spacing.lg,
        },
        windowTitle: {
            fontFamily: typography.fontFamily.display,
            fontSize: isMobile ? 20 : typography.fontSize.xxl,
            lineHeight: isMobile ? 24 : 32,
            color: colors.text,
        },

        // Secciones: una pantalla cada una, contenido arriba.
        section: {
            minHeight: '100vh',
            width: '100%',
            alignItems: 'center',
            paddingVertical: isMobile ? 72 : 96,
            backgroundColor: colors.surface,
        },
        band: {
            minHeight: '100vh',
            width: '100%',
            alignItems: 'center',
            paddingVertical: isMobile ? 72 : 96,
            backgroundColor: colors.background,
        },
        wrap: {
            width: '100%',
            maxWidth: CONTENT_WIDTH,
            alignSelf: 'center',
            gap: spacing.xl,
            paddingHorizontal: isMobile ? spacing.screenPadding : spacing.xl,
        },
        h2: {
            fontFamily: typography.fontFamily.display,
            fontSize: isMobile ? 30 : 48,
            lineHeight: isMobile ? 34 : 50,
            fontWeight: typography.fontWeight.regular,
            letterSpacing: isMobile ? -0.8 : -1.5,
            color: colors.text,
        },
        lead: {
            maxWidth: 620,
            fontSize: isMobile ? 17 : typography.fontSize.lg,
            lineHeight: isMobile ? 26 : 30,
            color: colors.special,
        },

        // Sección del reto: texto a la izquierda, fotografía a la derecha.
        split: {
            flexDirection: isMobile ? 'column' : 'row',
            alignItems: 'flex-start',
            gap: isMobile ? spacing.xl : spacing.xxl,
        },
        splitText: {
            flex: 1,
            gap: spacing.md,
        },
        fact: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            marginTop: spacing.xs,
        },
        stat: {
            fontFamily: typography.fontFamily.display,
            fontSize: isMobile ? 32 : 38,
            lineHeight: isMobile ? 36 : 42,
            letterSpacing: -1,
            color: colors.primary,
        },
        factText: {
            flex: 1,
            maxWidth: 340,
        },
        photoFrame: {
            width: isMobile ? '100%' : '46%',
            aspectRatio: isMobile ? 4 / 3 : 4 / 5,
            borderRadius: radius.card,
            overflow: 'hidden',
            backgroundColor: colors.background,
        },
        photo: {
            width: '100%',
            height: '100%',
        },

        // Pasos: tres tarjetas y una fotografía ancha del uso real.
        stepGrid: {
            flexDirection: isMobile ? 'column' : 'row',
            gap: spacing.md,
        },
        stepCard: {
            flex: 1,
            gap: spacing.xs,
            padding: spacing.md,
            borderRadius: radius.card,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
        },
        stepHead: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: spacing.xs,
        },
        stepNumber: {
            width: 32,
            height: 32,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: radius.full,
            backgroundColor: colors.primary,
        },
        strip: {
            width: '100%',
            height: 260,
            borderRadius: radius.card,
        },

        // Consulta abierta: la ventana de la bandeja con su detalle.
        consultWindow: {
            height: isMobile ? 380 : 440,
            borderRadius: radius.card,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            overflow: 'hidden',
        },
        consultBody: {
            flex: 1,
            flexDirection: 'row',
        },
        consultList: {
            width: 340,
            borderRightWidth: 1,
            borderRightColor: colors.border,
            backgroundColor: colors.background,
        },
        consultRow: {
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.sm,
            paddingVertical: spacing.sm,
            paddingHorizontal: spacing.md,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
        },
        consultName: {
            flex: 1,
        },
        consultDetail: {
            flex: 1,
            gap: spacing.sm,
            padding: isMobile ? spacing.md : spacing.lg,
        },
        consultNote: {
            marginTop: 'auto',
        },
        treatmentRow: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
        },
        treatmentText: {
            flex: 1,
        },

        // Banda oscura con fotografía de fondo y las funciones.
        darkBand: {
            minHeight: '100vh',
            width: '100%',
            alignItems: 'center',
            paddingVertical: isMobile ? 72 : 96,
            backgroundColor: colors.special,
            overflow: 'hidden',
        },
        darkBackground: {
            ...StyleSheet.absoluteFillObject,
        },
        darkOverlay: {
            ...StyleSheet.absoluteFillObject,
            backgroundColor: colors.special,
            opacity: 0.9,
        },
        onDark: {
            color: colors.textOnPrimary,
        },
        featureGrid: {
            flexDirection: isMobile ? 'column' : 'row',
            gap: isMobile ? spacing.xl : spacing.xxl,
        },
        feature: {
            flex: 1,
            gap: spacing.xs,
            maxWidth: 340,
        },

        // Cierre y footer comparten la última pantalla.
        closing: {
            minHeight: '100vh',
            width: '100%',
            alignItems: 'center',
            paddingVertical: isMobile ? 72 : 96,
            backgroundColor: colors.surface,
        },
        // El footer se ancla al pie de la última pantalla.
        closingWrap: {
            flex: 1,
            justifyContent: 'space-between',
        },
        closeBlock: {
            gap: spacing.md,
            maxWidth: 720,
        },
        // Mismo tamaño que el resto de h2: una sola escala de titulares.
        closeTitle: {
            fontFamily: typography.fontFamily.display,
            fontSize: isMobile ? 30 : 48,
            lineHeight: isMobile ? 34 : 50,
            fontWeight: typography.fontWeight.regular,
            letterSpacing: isMobile ? -0.8 : -1.5,
            color: colors.text,
        },
        footer: {
            flexDirection: isMobile ? 'column' : 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.sm,
            paddingTop: spacing.md,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            marginTop: 'auto',
        },
    });
