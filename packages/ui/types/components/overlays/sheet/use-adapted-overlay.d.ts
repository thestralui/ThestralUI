import type { ThestralUIChangeEventDetails } from '../../../styling/eventDetails.js';
import type { FocusScopeProps } from '../../../behaviors/focus/scope/types.js';
type OverlayContent = {
    id?: string;
    role?: string;
    'aria-label'?: string;
    'aria-labelledby'?: string;
    'aria-describedby'?: string;
    accessibilityLabel?: string;
    trapFocus?: boolean;
    enableRemoveScroll?: boolean;
    alwaysDisable?: {
        'remove-scroll'?: boolean;
    };
    disableFocusScope?: boolean;
    onOpenAutoFocus?: FocusScopeProps['onMountAutoFocus'];
    onCloseAutoFocus?: FocusScopeProps['onUnmountAutoFocus'] | false;
    onEscapeKeyDown?: (details: ThestralUIChangeEventDetails<'escape-key'>) => void;
    onPointerDownOutside?: (details: ThestralUIChangeEventDetails<'outside-press'>) => void;
    onFocusOutside?: (details: ThestralUIChangeEventDetails<'focus-out'>) => void;
    onInteractOutside?: (details: ThestralUIChangeEventDetails<'outside-press' | 'focus-out'>) => void;
};
export declare function useAdaptedOverlay(): OverlayContent | undefined;
export {};
//# sourceMappingURL=use-adapted-overlay.d.ts.map