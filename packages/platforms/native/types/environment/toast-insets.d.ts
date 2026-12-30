type WindowHost = {
    measureInWindow(read: (x: number, y: number, width: number, height: number) => void): void;
};
export declare function measureToastInset(host: {
    current: WindowHost | null;
}, generation: {
    current: number;
}, portalToRoot: boolean | undefined, bottom: number, windowHeight: () => number, onInset: (inset: number) => void): void;
export {};
//# sourceMappingURL=toast-insets.d.ts.map