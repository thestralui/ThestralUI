import type { MediaQueryList, Size, WindowSize } from '@thestralui/contracts/environment/viewport';
type Subscription = {
    remove(): void;
};
type InputCapabilities = {
    hover: boolean;
    touch: boolean;
};
type InputBridge = {
    inputCapabilities?(): InputCapabilities;
    addListener(name: 'onInputCapabilities', receive: (input: InputCapabilities) => void): Subscription;
};
type NativeQuery = MediaQueryList & {
    match(query: string, size: Size): boolean;
    getSnapshot(): boolean;
};
interface MediaHost {
    Dimensions: {
        get(name: 'window'): WindowSize;
        addEventListener(event: 'change', listener: () => void): Subscription;
    };
    AccessibilityInfo: {
        isReduceMotionEnabled(): Promise<boolean>;
        addEventListener(event: 'reduceMotionChanged', listener: (value: boolean) => void): Subscription;
    };
}
export declare function createMediaQueries(native: MediaHost, readInput: () => InputBridge | undefined): new (query: string) => NativeQuery;
export {};
//# sourceMappingURL=media.d.ts.map