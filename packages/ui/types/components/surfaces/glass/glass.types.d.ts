import type { RNThestralUIViewNonStyleProps } from '../../../styling/types/native-view.js';
import type { ColorTokens, GetProps, SpaceTokens, StackStyleBase, StaticConfigPublic, TamaDefer, ThemeTokens, ThestralUIComponent, ThestralUIElement } from '../../../styling/types/types.js';
import type { TypographyRole } from '../../../styling/typography/typographyTokens.js';
import type { SymbolEffect } from './appearance.js';
import type { MenuItem } from '../../overlays/menu/menu.model.js';
import type { YStack } from '../../layout/stack/index.js';
import type { ReactNode } from 'react';
export type GlassExtraProps = {
    /** Override the app design on the adaptive glass entry. */
    native?: import('@thestralui/core/controls/platform').NativeValue<'mobile' | 'ios' | 'android'>;
    /** Override the system appearance of this effect only. */
    materialAppearance?: 'light' | 'dark';
    /** `regular` frosts the backdrop; `clear` lets more of it through. Default `regular`. */
    glassStyle?: 'regular' | 'clear';
    /** Theme or color token that tints the material. */
    tint?: ColorTokens | ThemeTokens;
    /** Explain why this surface requires an authored tint above 60% opacity. */
    opaqueTint?: string;
    /** Let the system effect respond to touches on this enabled surface and its content. */
    interactive?: boolean;
    /** Theme or color token drawn when no material is available or transparency is reduced. Default `background`. */
    surface?: ColorTokens | ThemeTokens;
};
type GlassHostProps = {
    children?: ReactNode;
    rel?: string;
    download?: boolean | string;
};
type MaterialFrame<Extra> = ThestralUIComponent<TamaDefer, ThestralUIElement, Omit<RNThestralUIViewNonStyleProps, keyof GlassHostProps | keyof Extra> & GlassHostProps & Extra, StackStyleBase, {}, StaticConfigPublic>;
export type GlassComponent = MaterialFrame<GlassExtraProps> & {
    Group: MaterialFrame<GlassGroupExtraProps>;
};
type SurfaceProps = Omit<GetProps<typeof YStack>, keyof GlassHostProps> & GlassHostProps;
export type GlassProps = Omit<SurfaceProps, keyof GlassExtraProps> & GlassExtraProps;
export type GlassGroupExtraProps = {
    /** Override the app design on the adaptive glass entry. */
    native?: import('@thestralui/core/controls/platform').NativeValue<'mobile' | 'ios' | 'android'>;
    /** Space token: how close Liquid Glass children get before they merge. */
    spacing?: SpaceTokens;
};
export type GlassGroupProps = SurfaceProps & GlassGroupExtraProps;
export type GlassButtonProps = Omit<GlassProps, 'interactive' | 'size' | 'glassStyle' | 'onPress' | 'onPressIn' | 'onPressOut' | 'onLongPress' | 'onClick'> & {
    ref?: React.Ref<ThestralUIElement>;
    /** Select the title's semantic size while preserving the native minimum touch target. */
    size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
    /** System configuration selected by Button. Omit to retain the glass action style. */
    buttonVariant?: 'filled' | 'tinted' | 'bordered' | 'plain' | 'destructive' | 'glass';
    /** Use the compact system filter style for a native chip. */
    filterChip?: boolean;
    /** Override the title role. Native buttons use the platform font by default. */
    typographyRole?: TypographyRole;
    /** Localized title drawn by the system button. */
    title?: string;
    /** SF Symbol used by the iOS button. Supply children for custom fallback content. */
    systemImage?: string;
    /** Additional leading SF Symbol in a title with a trailing disclosure. */
    leadingSystemImage?: string;
    /** Decoration applied to the title text of an inline choice. */
    titleUnderline?: 'dotted';
    /** Preferred SF Symbol size in points. Icon-only controls fit the symbol inside their content margins. */
    systemImageSize?: number;
    /** Ink for the iOS button's SF Symbol when it differs from its title. Prominent glass uses the system foreground. */
    systemImageColor?: GlassProps['tint'];
    /** Animate a changed symbol or selection through the system button. */
    symbolEffect?: SymbolEffect;
    /** Optical height of the iOS button, solid title or Android material inside its touch target. */
    compactHeight?: number;
    /** Optical width with compactHeight. Icons default to a square. Android rectangular titles may grow beyond this width. */
    compactWidth?: number;
    /** Stretch the Android circular icon's touch target to its row, keeping its face centered. */
    matchRowHeight?: boolean;
    imagePlacement?: 'leading' | 'trailing' | 'top';
    'aria-pressed'?: boolean;
    /** Override the system Dynamic Type category for an app-requested accessibility size. */
    contentSizeCategory?: 'accessibilityExtraExtraExtraLarge';
    shape?: 'capsule' | 'roundedRectangle' | 'circle';
    /** Override the iOS system button's material appearance over fixed artwork. Defaults to the current theme. */
    materialAppearance?: 'light' | 'dark';
    /** Backing tint of regular iOS glass or an Android material button while pressed. */
    highlightedTint?: GlassProps['tint'];
    /** Native prominent glass adjusts its tint for legibility and uses the system title color. */
    prominent?: boolean;
    /** Use an opaque system fill for a solid action alongside glass controls. */
    filled?: boolean;
    /** Regular and drawn button content color. On prominent iOS glass UIKit selects the foreground for contrast. */
    foregroundColor?: GlassProps['tint'];
    /** Preserve a disabled iOS title or a filled Android action's ink without fading its surface. Custom children supply their own ink. */
    disabledForegroundColor?: GlassProps['tint'];
    /** Menu owned by the button. The primary action opens it by default. */
    menu?: readonly MenuItem[];
    menuTrigger?: 'press' | 'longPress';
    menuSelection?: 'single';
    /** UIKit reports both presentation and dismissal, including dismissal without a selection. */
    onMenuOpenChange?: (open: boolean) => void;
    onPress?: () => void;
};
export {};
//# sourceMappingURL=glass.types.d.ts.map