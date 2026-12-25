import type { ThestralUIChangeEventDetails } from '@thestralui/core';
import type { FocusScopeProps } from '@thestralui/focus-scope';
export declare function useAdaptedOverlay(): {
    id?: string;
    role?: string;
    'aria-label'?: string;
    accessibilityLabel?: string;
    trapFocus?: boolean;
    disableFocusScope?: boolean;
    onOpenAutoFocus?: FocusScopeProps['onMountAutoFocus'];
    onCloseAutoFocus?: FocusScopeProps['onUnmountAutoFocus'] | false;
    onEscapeKeyDown?: (details: ThestralUIChangeEventDetails<'escape-key'>) => void;
    onPointerDownOutside?: (details: ThestralUIChangeEventDetails<'outside-press'>) => void;
    onFocusOutside?: (details: ThestralUIChangeEventDetails<'focus-out'>) => void;
    onInteractOutside?: (details: ThestralUIChangeEventDetails<'outside-press' | 'focus-out'>) => void;
    'aria-labelledby': string | undefined;
    'aria-describedby': string | undefined;
} | undefined;
//# sourceMappingURL=useAdaptedOverlay.d.ts.map