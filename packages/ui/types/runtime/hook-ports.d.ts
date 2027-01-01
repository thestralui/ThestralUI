import type { ComponentRef } from 'react';
import type { Layout } from '@thestralui/contracts/rendering/layout';
import type { ReactNode } from 'react';
import type { Preferences } from '@thestralui/contracts/environment/preferences';
import type { Viewport } from '@thestralui/contracts/environment/viewport';
import type { KeyboardMetrics } from '@thestralui/contracts/environment/insets';
export declare let useDefaultDirection: (enabled: boolean) => ReturnType<Preferences['getDirection']>;
export declare let getWindowSize: Viewport['getWindowSize'];
export declare let subscribe: Viewport['subscribe'];
export declare let useKeyboardFrame: (beforeAnimation?: boolean) => KeyboardMetrics | undefined;
export declare let keyboardVisibility: {
    useKeyboardVisible?: never;
    observeViewportHeight(report: (occluded: number) => void): void | (() => void);
} | {
    useKeyboardVisible(): boolean;
    observeViewportHeight?: never;
};
export declare let readClock: () => {
    now(): number;
} | undefined;
export declare let LayoutMeasurementController: (props: {
    disable: boolean;
    children: ReactNode;
}) => ReactNode;
export declare let registerLayoutNode: Layout<ComponentRef<'span'>>['registerLayoutNode'];
export declare function bindRuntimeHookPortsCommon(host: {
    useDefaultDirection: typeof useDefaultDirection;
    readClock: typeof readClock;
    LayoutMeasurementController: typeof LayoutMeasurementController;
    registerLayoutNode: typeof registerLayoutNode;
}): void;
export declare function bindRuntimeHookPortsPlatform(host: {
    getWindowSize: typeof getWindowSize;
    subscribe: typeof subscribe;
    useKeyboardFrame: typeof useKeyboardFrame;
    keyboardVisibility: typeof keyboardVisibility;
}): void;
//# sourceMappingURL=hook-ports.d.ts.map