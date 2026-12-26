/**
 * Copyright (c) Nicolas Gallagher.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @noflow
 */
import { type MeasureCb, type MeasureInWindowCb } from '@thestralui/use-element-layout';
export declare const UIManager: {
    blur(node: object): void;
    focus(node: object): void;
    measure(node: HTMLElement, callback: MeasureCb): Promise<import("@thestralui/use-element-layout").LayoutValue | null>;
    measureInWindow(node: HTMLElement, callback: MeasureInWindowCb): Promise<import("@thestralui/use-element-layout").WindowLayout | null>;
    measureLayout(node: HTMLElement | null, relativeToNativeNode: HTMLElement | null | undefined, _onFail: (() => void) | null | undefined, onSuccess: MeasureCb): void;
    configureNextLayoutAnimation(_config: unknown, onAnimationDidEnd: () => void): void;
    setLayoutAnimationEnabledExperimental(): void;
};
//# sourceMappingURL=index.d.ts.map