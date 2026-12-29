import { type ComponentType } from 'react';
export declare function createNavigationPrimitives(native: {
    AccessibilityInfo: {
        addEventListener(name: 'screenReaderChanged', callback: (value: boolean) => void): {
            remove(): void;
        };
        isScreenReaderEnabled(): Promise<boolean>;
    };
    Platform: {
        OS: string;
    };
    Image: ComponentType<{
        source: {
            uri: string;
        };
        accessible: boolean;
        alt: string;
        onError: () => void;
        style: {
            width: number | '100%';
            height: number | '100%';
        };
    }>;
}): {
    enterKeyType: () => "default" | "none";
    useVoiceOver: () => boolean;
    PortraitImage: ({ uri, onError }: {
        uri: string;
        onError: () => void;
    }) => import("react").ReactElement<{
        source: {
            uri: string;
        };
        accessible: boolean;
        alt: string;
        onError: () => void;
        style: {
            width: number | '100%';
            height: number | '100%';
        };
    }, string | import("react").JSXElementConstructor<any>>;
};
export declare function dismissSearchKeyboard<Host>(row: Host, restoring: boolean, material: {
    hideSearchKeyboard?(tag: number): Promise<unknown>;
    hideRestoredSearchKeyboard?(tag: number): Promise<unknown>;
} | undefined, findNodeHandle: (row: Host) => number | null | undefined): boolean;
type Bounds = {
    top: number;
    height: number;
    left?: number;
    width?: number;
};
export type ScrollMeasure = {
    getBoundingClientRect?: () => Bounds;
    readonly scrollTop?: number;
};
export declare function measurePane(host: ScrollMeasure): {
    top: number;
    height: number;
    left: number | undefined;
    width: number | undefined;
    scrollTop: number | undefined;
} | undefined;
export declare function measureGroup(host: ScrollMeasure): Bounds | undefined;
export {};
//# sourceMappingURL=navigationHosts.d.ts.map