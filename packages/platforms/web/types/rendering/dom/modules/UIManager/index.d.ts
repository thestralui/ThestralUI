/**
 * Copyright (c) Nicolas Gallagher.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @noflow
 */
import { type MeasureCb, type MeasureInWindowCb } from '../../../layout-binding.js';
import type { StyleValue } from '../setValueForStyles/dangerousStyleValue.js';
export declare const UIManager: {
    blur(node: object): void;
    focus(node: object): void;
    measure(node: HTMLElement, callback: MeasureCb): Promise<import("@thestralui/contracts/rendering/layout").LayoutValue | null>;
    measureInWindow(node: HTMLElement, callback: MeasureInWindowCb): Promise<import("@thestralui/contracts/rendering/layout").WindowLayout | null>;
    measureLayout(node: HTMLElement | null, relativeToNativeNode: HTMLElement | null | undefined, _onFail: (() => void) | null | undefined, onSuccess: MeasureCb): void;
    updateView(node: (HTMLElement | SVGElement) & {
        value?: unknown;
    }, props: Record<string, unknown> & {
        style?: Record<string, StyleValue> | null;
    }, _component?: unknown): void;
    configureNextLayoutAnimation(_config: unknown, onAnimationDidEnd: () => void): void;
    setLayoutAnimationEnabledExperimental(): void;
};
//# sourceMappingURL=index.d.ts.map