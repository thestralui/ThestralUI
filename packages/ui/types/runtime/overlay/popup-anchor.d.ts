import type { Rect } from '@thestralui/contracts/overlay/positioning';
import type { Frames } from '@thestralui/contracts/environment/frames';
import type { MeasureInWindowCb } from '@thestralui/contracts/rendering/layout';
type Anchor = {
    measureInWindow(read: MeasureInWindowCb): void;
};
type NativeWindow = {
    Keyboard: {
        metrics?(): {
            screenY: number;
        } | null | undefined;
        addListener(event: 'keyboardDidShow' | 'keyboardDidChangeFrame' | 'keyboardDidHide', notify: () => void): {
            remove(): void;
        };
    };
    Platform: {
        OS: string;
    };
    StatusBar: {
        currentHeight?: number | null;
    };
};
export declare let createAnchorObserver: (native: NativeWindow, requestFrame: (callback: () => void) => number, cancelFrame: Frames['cancelFrame']) => {
    watchKeyboard(update: () => void, setOpen: (open: boolean) => void): () => void;
    keyboardTop(): number;
    measureOverlay(root: Anchor): Promise<Rect>;
    relativePosition(host: unknown, x: number, y: number): Partial<Pick<Rect, 'x' | 'y'>> | Promise<Pick<Rect, 'x' | 'y'>>;
    observeAnchor(reference: unknown, update: () => void): (() => void) | undefined;
};
export declare function bindRuntimeOverlayPopupAnchor(host: {
    createAnchorObserver: typeof createAnchorObserver;
}): void;
export {};
//# sourceMappingURL=popup-anchor.d.ts.map