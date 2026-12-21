import { type ReactNode } from 'react';
import type { GlassButtonProps } from './types.js';
type TriggerProps = {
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
export declare function MenuFallback({ button, children, }: {
    button: GlassButtonProps;
    children: (trigger: TriggerProps) => ReactNode;
}): import("react").JSX.Element;
export {};
//# sourceMappingURL=MenuFallback.d.ts.map