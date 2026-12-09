/**
 * Documento: estilos de la molécula NavItem.
 * La variante `web` muestra icono y texto en fila con píldora al seleccionar;
 * la variante `mobile` apila el texto debajo del icono. En web el clic se
 * responde con una transición de escala y opacidad; nativo solo cambia la
 * opacidad (sin transición CSS).
 */
import { Platform, StyleSheet } from 'react-native';

export const NAV_ITEM_VARIANTS = ['web', 'mobile'];

/** Animación del clic: transición CSS solo válida en web. */
const pressTransition = Platform.OS === 'web'
    ? {
          transitionProperty: 'transform, opacity',
          transitionDuration: '200ms',
          transitionTimingFunction: 'ease-out',
      }
    : {};

export const getStyles = ({ colors, spacing, radius, typography }) =>
    StyleSheet.create({
        container: {
            flexDirection: 'row',
            alignItems: 'center',
            alignSelf: 'stretch',
            gap: spacing.sm,
            paddingVertical: spacing.xs,
            paddingHorizontal: spacing.sm,
            borderRadius: radius.button,
            ...pressTransition,
        },
        containerMobile: {
            flexDirection: 'column',
            gap: spacing.xs,
            paddingVertical: spacing.xs,
            paddingHorizontal: spacing.xs,
            borderRadius: radius.md,
        },
        selected: {
            backgroundColor: colors.primary,
        },
        pressed: {
            opacity: 0.65,
            // En web el elemento se encoge muy rápido al pulsar (para que un
            // clic corto alcance a verse) y vuelve con una salida más suave.
            ...(Platform.OS === 'web'
                ? {
                      transform: [{ scale: 0.93 }],
                      transitionDuration: '50ms',
                  }
                : {}),
        },
        label: {
            fontSize: typography.body.fontSize,
            fontWeight: typography.label.fontWeight,
        },
        labelMobile: {
            fontSize: typography.caption.fontSize,
            fontWeight: typography.caption.fontWeight,
        },
    });
