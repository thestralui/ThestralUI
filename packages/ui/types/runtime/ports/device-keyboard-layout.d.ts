import type { RefObject } from 'react';
import type { KeyboardMetrics } from '@thestralui/contracts/environment/insets';
type Origin = {
    x: number;
    y: number;
    windowID: string;
};
type MeasuredHost = {
    measureInWindow(callback: (x: number, y: number, width: number, height: number) => void): void;
};
type WindowBridge = {
    keyboardWindow?(tag: number): Promise<Origin | undefined>;
};
type WindowMetrics<Host> = {
    android: boolean;
    edgeToEdge(): boolean | undefined;
    statusBarHeight(): number | null | undefined;
    screenHeight(): number;
    tag(node: Host): number | null | undefined;
    readBridge(): WindowBridge | undefined;
};
export declare let measureKeyboardInset: <Host extends MeasuredHost>(host: RefObject<Host | null>, keyboard: KeyboardMetrics | undefined, safeEdge: number, state: {
    revision: RefObject<number>;
    pending: RefObject<boolean>;
    localHeight: RefObject<number>;
}, setInset: (inset: number) => void, metrics: WindowMetrics<Host>) => void;
export declare function bindDeviceKeyboardLayout(host: {
    measureKeyboardInset: typeof measureKeyboardInset;
}): void;
export {};
//# sourceMappingURL=device-keyboard-layout.d.ts.map