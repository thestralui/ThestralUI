import { type ReactNode } from 'react';
import type { GlassButtonProps } from './types.js';
type TriggerProps = {
    testID?: string;
    id?: string;
    nativeID?: string;
    'aria-haspopup': 'menu';
    'aria-expanded'?: boolean;
    accessibilityActions?: GlassButtonProps['accessibilityActions'];
    onAccessibilityAction?: GlassButtonProps['onAccessibilityAction'];
    onPress?: () => void;
    onLongPress?: () => void;
    onContextMenu?: (event: {
        preventDefault: () => void;
    }) => void;
};
export declare function MenuFallback(props: Parameters<typeof MenuFallbackContent>[0]): import("react").JSX.Element | null;
declare function MenuFallbackContent({ button, children, }: {
    button: GlassButtonProps;
    children: (trigger: TriggerProps) => ReactNode;
}): import("react").JSX.Element;
export {};
//# sourceMappingURL=MenuFallback.d.ts.map