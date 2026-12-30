type Accessibility = {
    addEventListener(event: 'screenReaderChanged', receive: (enabled: boolean) => void): {
        remove(): void;
    };
    isScreenReaderEnabled(): Promise<boolean>;
};
export declare let createScreenReaderStore: (accessibility: () => Accessibility) => {
    getReader(): boolean;
    subscribeReader(notify: () => void): () => void;
};
type MaterialOrder = {
    setRailReadingOrder?(tag: number, rtl: boolean): Promise<void>;
    setTabReadingOrder?(tag: number, rtl: boolean): Promise<void>;
};
export declare let setReadingOrder: (material: MaterialOrder | undefined, tabs: boolean, rtl: boolean, getTag: () => number | null | undefined) => void;
export declare function bindScreenReader(host: {
    createScreenReaderStore: typeof createScreenReaderStore;
    setReadingOrder: typeof setReadingOrder;
}): void;
export {};
//# sourceMappingURL=screen-reader.d.ts.map