import type { ComponentRef } from 'react';
export declare let observeSlider: (host: unknown, measureLayout: () => void) => (() => void) | undefined;
export declare let preventRailScroll: (host: unknown, touchAction: string) => (() => void) | undefined;
export declare let focusLeftRail: (node: unknown) => boolean | null;
export declare let notifySliderInput: (input: ComponentRef<'input'>) => void;
export declare function bindSliderLayout(host: {
    observeSlider: typeof observeSlider;
    preventRailScroll: typeof preventRailScroll;
    focusLeftRail: typeof focusLeftRail;
    notifySliderInput: typeof notifySliderInput;
}): void;
//# sourceMappingURL=slider-layout.d.ts.map