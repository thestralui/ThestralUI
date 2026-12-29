import type { Direction, SliderContextValue } from './slider.types.js';
export declare const SLIDER_NAME = "Slider";
export declare const sliderTouchAction: (orientation: SliderContextValue['orientation']) => "pan-x pinch-zoom" | "pan-y pinch-zoom";
export declare const SliderContext: import("../../../styling/types/types.js").StyledContext<SliderContextValue, "max" | "min" | "orientation" | "size">;
export declare const SliderProvider: import("react").Provider<SliderContextValue> & import("react").ProviderExoticComponent<Partial<SliderContextValue> & {
    children?: import("react").ReactNode;
    scope?: string;
}>, useSliderContext: (scope?: string) => SliderContextValue;
export declare const SliderOrientationProvider: import("react").Provider<{
    startEdge: 'bottom' | 'left' | 'right';
    endEdge: 'top' | 'right' | 'left';
    sizeProp: 'width' | 'height';
    size: number;
    direction: number;
}> & import("react").ProviderExoticComponent<Partial<{
    startEdge: 'bottom' | 'left' | 'right';
    endEdge: 'top' | 'right' | 'left';
    sizeProp: 'width' | 'height';
    size: number;
    direction: number;
}> & {
    children?: import("react").ReactNode;
    scope?: string;
}>, useSliderOrientationContext: (scope?: string) => {
    startEdge: 'bottom' | 'left' | 'right';
    endEdge: 'top' | 'right' | 'left';
    sizeProp: 'width' | 'height';
    size: number;
    direction: number;
};
export declare const PAGE_KEYS: string[];
export declare const ARROW_KEYS: string[];
export declare const BACK_KEYS: Record<Direction, string[]>;
//# sourceMappingURL=slider.constants.d.ts.map