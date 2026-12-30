import type { Scope } from '../../../hooks/create-context/index.js';
import type { ThestralUIChangeEventDetails } from '../../../styling/eventDetails.js';
import type React from 'react';
export type ScopedProps<P> = P & {
    __scopeFocusScope?: Scope;
};
export interface FocusScopeProps {
    /**
     * @default true
     */
    enabled?: boolean;
    /**
     * When `true`, tabbing from last item will focus first tabbable
     * and shift+tab from first item will focus last tababble.
     * @default false
     */
    loop?: boolean;
    /**
     * When `true`, focus cannot escape the focus scope via keyboard,
     * pointer, or a programmatic focus.
     * @default false
     */
    trapped?: boolean;
    /**
     * When `true`, enables a "zero focus" mode: while active, focus is
     * allowed neither inside nor outside the scope. Any element that
     * receives focus is immediately blurred so `document.activeElement`
     * settles on `document.body`. Takes precedence over `trapped` and
     * auto-focus behavior. Web only.
     * @default false
     */
    noFocus?: boolean;
    /**
     * Event handler called when auto-focusing on mount.
     * Can be canceled.
     */
    onMountAutoFocus?: (details: ThestralUIChangeEventDetails<'trigger-focus', Event>) => void;
    /**
     * Event handler called when auto-focusing on unmount.
     * Can be canceled.
     */
    onUnmountAutoFocus?: (details: ThestralUIChangeEventDetails<'focus-out', Event>) => void;
    /**
     * If unmount is animated, you want to force re-focus at start of animation not after
     */
    forceUnmount?: boolean;
    /**
     * When true, waits for idle before focusing. When a number, waits that many ms.
     * This prevents reflows during animations.
     * @default true
     */
    focusOnIdle?: boolean | number | {
        min?: number;
        max?: number;
    };
    children?: React.ReactNode;
    asChild?: boolean;
}
//# sourceMappingURL=types.d.ts.map