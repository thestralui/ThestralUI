import type { ComponentRef } from 'react';
type PointerHost = Pick<ComponentRef<'div'>, 'getBoundingClientRect' | 'setPointerCapture' | 'hasPointerCapture'>;
export declare let pointerBounds: (target: PointerHost) => ReturnType<ComponentRef<'span'>['getBoundingClientRect']>;
export declare let captureDrag: (target: PointerHost, id: number, start: boolean) => boolean;
export declare function bindDrag(host: {
    pointerBounds: typeof pointerBounds;
    captureDrag: typeof captureDrag;
}): void;
export {};
//# sourceMappingURL=drag.d.ts.map