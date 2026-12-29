import type { ComponentType, ReactElement } from 'react';
export declare let createNavigationPrimitives: (native: {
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
}) => {
    enterKeyType: () => 'default' | 'none';
    useVoiceOver: () => boolean;
    PortraitImage: (props: {
        uri: string;
        onError: () => void;
    }) => ReactElement;
};
export declare let dismissSearchKeyboard: <Host>(row: Host, restoring: boolean, material: {
    hideSearchKeyboard?(tag: number): Promise<unknown>;
    hideRestoredSearchKeyboard?(tag: number): Promise<unknown>;
} | undefined, findNodeHandle: (row: Host) => number | null | undefined) => boolean;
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
export declare let measurePane: (host: ScrollMeasure) => (Bounds & {
    scrollTop?: number;
}) | undefined;
export declare let measureGroup: (host: ScrollMeasure) => Bounds | undefined;
export declare function bindNavigation(host: {
    createNavigationPrimitives: typeof createNavigationPrimitives;
    dismissSearchKeyboard: typeof dismissSearchKeyboard;
    measurePane: typeof measurePane;
    measureGroup: typeof measureGroup;
}): void;
export declare let navigationHintColor: (ink: string, _surface: string) => string;
export declare function bindNavigationHint(host: typeof navigationHintColor): void;
export {};
//# sourceMappingURL=navigation.d.ts.map