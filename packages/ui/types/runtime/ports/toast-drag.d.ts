import type { ComponentRef } from 'react';
type Wrapper = ComponentRef<'span'>;
export declare let moveToast: (element: Wrapper, x: number, y: number, resetOpacity?: boolean) => void;
export declare let animateSpring: (element: Wrapper, fromX: number, fromY: number, toX: number, toY: number, config: {
    damping?: number;
    stiffness?: number;
    mass?: number;
    initialVelocityX?: number;
    initialVelocityY?: number;
    fadeOut?: boolean;
}, onComplete?: () => void) => () => void;
export declare function bindToastDrag(host: {
    moveToast: typeof moveToast;
    animateSpring: typeof animateSpring;
}): void;
export {};
//# sourceMappingURL=toast-drag.d.ts.map