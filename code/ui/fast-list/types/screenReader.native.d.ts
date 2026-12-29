type Accessibility = {
    addEventListener(event: 'screenReaderChanged', receive: (enabled: boolean) => void): {
        remove(): void;
    };
    isScreenReaderEnabled(): Promise<boolean>;
};
export declare function createScreenReaderStore(accessibility: () => Accessibility): {
    getReader(): boolean;
    subscribeReader(notify: () => void): () => void;
};
type MaterialOrder = {
    setRailReadingOrder?(tag: number, rtl: boolean): Promise<void>;
    setTabReadingOrder?(tag: number, rtl: boolean): Promise<void>;
};
export declare function setReadingOrder(material: MaterialOrder | undefined, tabs: boolean, rtl: boolean, getTag: () => number | null | undefined): void;
export {};
//# sourceMappingURL=screenReader.native.d.ts.map