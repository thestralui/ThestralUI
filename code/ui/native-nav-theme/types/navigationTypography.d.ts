import { useTypography } from '@thestralui/web/typography';
import type { NavigationAction, NavigationBarProps, NavigationMenu, NavigationToolbarProps } from './stackTypes.js';
type Typography = ReturnType<typeof useTypography>;
/** Expo Router's UIKit font properties take final points. Its host applies no text ramp. */
export declare function useNavigationFont(type: Typography, titleColor?: string): {
    fontFamily: string;
    fontSize: number;
    fontWeight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
    color?: string | undefined;
};
export declare function NavigationItemTitle({ inline, title, subtitle, menu, alignment, titleRole, foregroundColor, }: {
    inline?: boolean;
    title?: string;
    subtitle?: string;
    menu?: NavigationMenu;
    alignment?: NavigationBarProps['titleAlignment'];
    titleRole?: NavigationBarProps['titleRole'];
    foregroundColor?: string;
}): import("react").JSX.Element | null;
export declare function SystemAccessoryButton({ symbol, label, onPress, }: {
    symbol: string;
    label: string;
    onPress: () => void;
}): import("react").JSX.Element | null;
export declare const hasHeaderSymbolControl: boolean;
export declare function NavigationItemButton({ action, dark, foregroundColor, }: {
    action: NavigationAction;
    dark: boolean;
    foregroundColor?: string;
}): import("react").JSX.Element | null;
export declare function NavigationPortrait({ action, pinned, }: {
    action: NavigationAction;
    pinned?: boolean;
}): import("react").JSX.Element | null;
export declare function NavigationSearchFont({ typography, accessory, submitKey, prompt, }: {
    submitKey?: string;
    prompt?: {
        full: string;
        compact: string;
    };
    typography: Typography;
    accessory?: Pick<NavigationAction, 'id' | 'label' | 'systemImage' | 'onPress'>;
}): import("react").JSX.Element | null;
export declare function systemActionToolbar({ groups }: NavigationToolbarProps, typography: Typography, tint: string): import("react").JSX.Element | null;
export {};
//# sourceMappingURL=navigationTypography.d.ts.map