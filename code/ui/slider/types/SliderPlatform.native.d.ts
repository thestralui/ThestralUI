import { ControlInput, type MessageCatalog, shouldRenderNativePlatform } from '@thestralui/core';
import * as React from 'react';
import type { Slider } from './Slider.js';
import type { Direction, SliderProps } from './types.js';
export declare const iosRangeThumbSize = 28;
export declare function useSliderPlatform(props: SliderProps, count: number): import("@thestralui/core").ExplicitNativePlatform | null;
export declare function IOSRangeParts({ scope, count, children, parts: { Track: SliderTrack, TrackActive: SliderActive, Thumb: SliderThumb }, }: {
    scope?: string;
    count: number;
    children?: React.ReactNode;
    parts: typeof Slider;
}): React.ReactElement | null;
export declare function renderSystemSlider({ sliderProps, SliderThumb, messages, composedRefs, values, disabled, min, lastTick, step, minStepsBetweenThumbs, direction, platform, snappedValue, updateValues, setValues, }: {
    sliderProps: SliderProps;
    SliderThumb: React.ElementType;
    messages: MessageCatalog;
    composedRefs: React.ComponentProps<typeof ControlInput>['ref'];
    values: number[];
    disabled: boolean;
    min: number;
    lastTick: number;
    step: number;
    minStepsBetweenThumbs: number;
    direction: Direction;
    platform: NonNullable<ReturnType<typeof shouldRenderNativePlatform>>;
    snappedValue(value: number): number;
    updateValues(value: number, index: number): void;
    setValues(values: number[]): void;
}): React.ReactElement | null;
//# sourceMappingURL=SliderPlatform.native.d.ts.map