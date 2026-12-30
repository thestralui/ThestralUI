/**
 * Copyright (c) Nicolas Gallagher.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @noflow
 */
export declare const NativeModules: {
    UIManager: {
        blur(node: object): void;
        focus(node: object): void;
        measure(node: HTMLElement, callback: import("@thestralui/contracts/rendering/layout").MeasureCb): Promise<import("@thestralui/contracts/rendering/layout").LayoutValue | null>;
        measureInWindow(node: HTMLElement, callback: import("@thestralui/contracts/rendering/layout").MeasureInWindowCb): Promise<import("@thestralui/contracts/rendering/layout").WindowLayout | null>;
        measureLayout(node: HTMLElement | null, relativeToNativeNode: HTMLElement | null | undefined, _onFail: (() => void) | null | undefined, onSuccess: import("@thestralui/contracts/rendering/layout").MeasureCb): void;
        updateView(node: (HTMLElement | SVGElement) & {
            value?: unknown;
        }, props: Record<string, unknown> & {
            style?: Record<string, import("../../rendering/dom/modules/setValueForStyles/dangerousStyleValue.js").StyleValue> | null;
        }, _component?: unknown): void;
        configureNextLayoutAnimation(_config: unknown, onAnimationDidEnd: () => void): void;
        setLayoutAnimationEnabledExperimental(): void;
    };
};
//# sourceMappingURL=index.d.ts.map