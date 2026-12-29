import type { ComponentRef } from 'react';
type PointerHost = Pick<ComponentRef<'div'>, 'ownerDocument' | 'releasePointerCapture' | 'setPointerCapture'>;
export declare let capturePointer: (target: PointerHost, id: number) => void;
export declare let releaseCapture: (target: PointerHost | null, id: number) => void;
export declare let hasSelection: (target: PointerHost) => boolean;
export declare let blockSelection: (target: PointerHost) => () => void;
export declare let isInteractiveTarget: (host: unknown) => boolean;
export declare function bindCapture(host: {
    capturePointer: typeof capturePointer;
    releaseCapture: typeof releaseCapture;
    hasSelection: typeof hasSelection;
    blockSelection: typeof blockSelection;
    isInteractiveTarget: typeof isInteractiveTarget;
}): void;
export {};
//# sourceMappingURL=capture.d.ts.map