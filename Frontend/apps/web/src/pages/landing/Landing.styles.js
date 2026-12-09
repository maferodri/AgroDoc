/**
 * Documento: estilos de la landing web.
 * Un solo ancho de lectura (1120) y bordes iguales en todas las secciones.
 * Los titulares usan la familia display del tema; espaciados, colores y radios
 * salen de tokens. `isMobile` ajusta tamaño y apilado porque la página es solo web.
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
            gap: spacing.lg,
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

        // Héroe en dos columnas: mensaje a la izquierda, producto a la derecha.
        hero: {
            minHeight: '100vh',
            width: '100%',
            justifyContent: 'center',
            paddingTop: isMobile ? 112 : 132,
            paddingBottom: isMobile ? 64 : 88,
            overflow: 'hidden',
            backgroundColor: colors.surface,
        },
        heroWrap: {
            width: '100%',
            maxWidth: CONTENT_WIDTH,
            alignSelf: 'center',
            flexDirection: isMobile ? 'column' : 'row',
            alignItems: isMobile ? 'stretch' : 'center',
            gap: isMobile ? spacing.xxl : spacing.xxl,
            paddingHorizontal: isMobile ? spacing.screenPadding : spacing.xl,
        },
        heroText: {
            flex: 1,
            alignItems: 'flex-start',
            gap: spacing.md,
        },
        pill: {
            paddingVertical: 6,
            paddingHorizontal: spacing.sm,
            borderRadius: radius.full,
            borderWidth: 1,
            borderColor: colors.border,
        },
        heroTitle: {
            maxWidth: 640,
            fontFamily: typography.fontFamily.display,
            fontSize: isMobile ? 40 : 64,
            lineHeight: isMobile ? 44 : 68,
            fontWeight: typography.fontWeight.regular,
            letterSpacing: isMobile ? -1.2 : -2.2,
            color: colors.text,
        },
        heroLead: {
            maxWidth: 560,
            fontSize: isMobile ? 16 : typography.fontSize.lg,
            lineHeight: isMobile ? 24 : 30,
            color: colors.special,
        },
        heroActions: {
            flexDirection: isMobile ? 'column' : 'row',
            alignItems: isMobile ? 'stretch' : 'center',
            flexWrap: 'wrap',
            gap: spacing.sm,
            marginTop: spacing.xs,
        },
        trustRow: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: spacing.sm,
            marginTop: spacing.xs,
        },
        trustItem: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
        },
        heroVisual: {
            flex: 1,
            width: '100%',
            maxWidth: 520,
            alignSelf: 'center',
            gap: spacing.sm,
        },
        window: {
            height: isMobile ? 250 : 300,
            borderRadius: radius.card,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            overflow: 'hidden',
            boxShadow: `${shadow.lg.offsetX}px ${shadow.lg.offsetY}px ${shadow.lg.blur}px ${shadow.lg.spread}px ${shadow.lg.color}`,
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
        heroNote: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.xs,
            padding: spacing.sm,
            borderRadius: radius.card,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.background,
        },
        heroNoteText: {
            flex: 1,
        },

        // Secciones: contenido arriba y aire entre bloques.
        section: {
            width: '100%',
            alignItems: 'center',
            paddingVertical: isMobile ? 64 : 96,
            backgroundColor: colors.surface,
        },
        band: {
            width: '100%',
            alignItems: 'center',
            paddingVertical: isMobile ? 64 : 96,
            backgroundColor: colors.background,
        },
        wrap: {
            width: '100%',
            maxWidth: CONTENT_WIDTH,
            alignSelf: 'center',
            gap: spacing.xl,
            paddingHorizontal: isMobile ? spacing.screenPadding : spacing.xl,
        },
        sectionHead: {
            gap: spacing.xs,
            maxWidth: 720,
        },
        sectionHeadCenter: {
            alignItems: 'center',
            alignSelf: 'center',
        },
        h2: {
            fontFamily: typography.fontFamily.display,
            fontSize: isMobile ? 30 : 46,
            lineHeight: isMobile ? 34 : 50,
            fontWeight: typography.fontWeight.regular,
            letterSpacing: isMobile ? -0.8 : -1.5,
            color: colors.text,
        },
        lead: {
            maxWidth: 640,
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
        checkList: {
            gap: spacing.xs,
            marginTop: spacing.xs,
        },
        checkRow: {
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: spacing.xs,
        },
        checkText: {
            flex: 1,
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
            padding: spacing.lg,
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
        stepIconWrap: {
            width: 44,
            height: 44,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: radius.full,
            backgroundColor: colors.secondary,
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
            width: '100%',
            alignItems: 'center',
            paddingVertical: isMobile ? 64 : 96,
            backgroundColor: colors.special,
            overflow: 'hidden',
        },
        darkBackground: {
            ...StyleSheet.absoluteFillObject,
        },
        darkOverlay: {
            ...StyleSheet.absoluteFillObject,
            backgroundColor: colors.special,
            opacity: 0.92,
        },
        onDark: {
            color: colors.textOnPrimary,
        },
        onDarkLead: {
            color: colors.textOnPrimary,
            opacity: 0.82,
        },
        onDarkBody: {
            color: colors.textOnPrimary,
            opacity: 0.8,
        },
        featureGrid: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: isMobile ? spacing.lg : spacing.xl,
        },
        feature: {
            flexGrow: 1,
            flexBasis: isMobile ? '100%' : '30%',
            gap: spacing.xs,
        },
        featureIcon: {
            width: 48,
            height: 48,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: radius.full,
            backgroundColor: colors.primary,
            marginBottom: spacing.xs,
        },

        // Cultivos: una tarjeta por cultivo, con sus problemas más comunes.
        cropGrid: {
            flexDirection: isMobile ? 'column' : 'row',
            gap: spacing.md,
        },
        cropCard: {
            flex: 1,
            borderRadius: radius.card,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            overflow: 'hidden',
        },
        cropAccent: {
            height: 8,
            width: '100%',
        },
        cropAccentSuccess: {
            backgroundColor: colors.successSoft,
        },
        cropAccentInfo: {
            backgroundColor: colors.infoSoft,
        },
        cropAccentNeutral: {
            backgroundColor: colors.neutralSoft,
        },
        cropBody: {
            gap: spacing.xs,
            padding: spacing.lg,
        },
        cropName: {
            fontFamily: typography.fontFamily.display,
            fontSize: typography.fontSize.xxl,
            lineHeight: 34,
            color: colors.text,
        },
        cropIssues: {
            gap: 6,
            marginTop: spacing.xs,
        },
        cropIssue: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.xs,
        },
        cropIssueDot: {
            width: 6,
            height: 6,
            borderRadius: radius.full,
            backgroundColor: colors.primary,
        },

        // Demo: texto y controles a la izquierda, resultado a la derecha.
        demoWrap: {
            flexDirection: isMobile ? 'column' : 'row',
            alignItems: 'center',
            gap: isMobile ? spacing.xl : spacing.xxl,
        },
        demoText: {
            flex: 1,
            gap: spacing.md,
        },
        demoTabs: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: spacing.xs,
        },
        demoTab: {
            paddingVertical: spacing.xs,
            paddingHorizontal: spacing.sm,
            borderRadius: radius.full,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
        },
        demoTabHover: {
            borderColor: colors.primary,
        },
        demoTabActive: {
            borderColor: colors.primary,
            backgroundColor: colors.primary,
        },
        demoVisual: {
            flex: 1,
            width: '100%',
        },
        demoWindow: {
            borderRadius: radius.card,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            overflow: 'hidden',
            boxShadow: `${shadow.lg.offsetX}px ${shadow.lg.offsetY}px ${shadow.lg.blur}px ${shadow.lg.spread}px ${shadow.lg.color}`,
        },
        demoBody: {
            flexDirection: isMobile ? 'column' : 'row',
        },
        demoPhoto: {
            width: isMobile ? '100%' : '42%',
            height: isMobile ? 180 : 300,
        },
        demoContent: {
            flex: 1,
            gap: spacing.sm,
            padding: spacing.lg,
        },
        demoBadgeRow: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.sm,
        },
        demoCropTag: {
            paddingVertical: 4,
            paddingHorizontal: spacing.xs,
            borderRadius: radius.full,
            backgroundColor: colors.secondary,
        },
        demoActions: {
            flexDirection: isMobile ? 'column' : 'row',
            alignItems: isMobile ? 'stretch' : 'center',
            flexWrap: 'wrap',
            gap: spacing.sm,
        },

        // Cierre sobre el verde claro y footer blanco.
        closing: {
            width: '100%',
            alignItems: 'center',
            paddingVertical: isMobile ? 72 : 96,
            backgroundColor: colors.secondary,
        },
        closingWrap: {
            width: '100%',
            maxWidth: CONTENT_WIDTH,
            alignSelf: 'center',
            paddingHorizontal: isMobile ? spacing.screenPadding : spacing.xl,
        },
        closeBlock: {
            gap: spacing.md,
            maxWidth: 720,
        },
        closeTitle: {
            fontFamily: typography.fontFamily.display,
            fontSize: isMobile ? 30 : 48,
            lineHeight: isMobile ? 34 : 50,
            fontWeight: typography.fontWeight.regular,
            letterSpacing: isMobile ? -0.8 : -1.5,
            color: colors.text,
        },
        closeLead: {
            maxWidth: 560,
            fontSize: isMobile ? 17 : typography.fontSize.lg,
            lineHeight: isMobile ? 26 : 30,
            color: colors.special,
        },
        closeActions: {
            flexDirection: isMobile ? 'column' : 'row',
            alignItems: isMobile ? 'stretch' : 'center',
            gap: spacing.sm,
            marginTop: spacing.xs,
        },
        footerBand: {
            width: '100%',
            alignItems: 'center',
            paddingVertical: isMobile ? spacing.xxl : 64,
            paddingHorizontal: isMobile ? spacing.screenPadding : spacing.xl,
            backgroundColor: colors.surface,
            borderTopWidth: 1,
            borderTopColor: colors.border,
        },
        footerGrid: {
            width: '100%',
            maxWidth: CONTENT_WIDTH,
            flexDirection: isMobile ? 'column' : 'row',
            gap: isMobile ? spacing.xl : spacing.xxl,
        },
        footerBrand: {
            flex: 1.4,
            gap: spacing.xs,
        },
        footerTagline: {
            maxWidth: 340,
        },
        footerColumn: {
            flex: 1,
            gap: spacing.xs,
        },
        footerLink: {
            alignSelf: 'flex-start',
            paddingVertical: 2,
        },
        footerLinkHover: {
            opacity: 0.65,
        },
        footerTeamNote: {
            marginTop: spacing.xs,
        },
        footerBottom: {
            width: '100%',
            maxWidth: CONTENT_WIDTH,
            flexDirection: isMobile ? 'column' : 'row',
            alignItems: isMobile ? 'flex-start' : 'center',
            justifyContent: 'space-between',
            gap: spacing.xs,
            paddingTop: spacing.md,
            marginTop: isMobile ? spacing.lg : spacing.xl,
            borderTopWidth: 1,
            borderTopColor: colors.border,
        },
    });
