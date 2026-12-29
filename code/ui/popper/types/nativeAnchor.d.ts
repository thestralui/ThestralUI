type Measurement = {
    x: number;
    y: number;
    width: number;
    height: number;
};
type Anchor = {
    measureInWindow(read: (x: number, y: number, width: number, height: number) => void): void;
};
type WindowHost = {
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
export declare function createAnchorObserver(native: WindowHost, requestFrame: (callback: () => void) => number, cancelFrame: (frame: number) => void): {
    watchKeyboard: (update: () => void, setOpen: (open: boolean) => void) => () => void;
    keyboardTop: () => number;
    measureOverlay: (root: Anchor) => Promise<Measurement>;
    relativePosition: (element: unknown, x: number, y: number) => {};
    observeAnchor: (reference: unknown, update: () => void) => (() => void) | undefined;
};
export {};
//# sourceMappingURL=nativeAnchor.d.ts.map