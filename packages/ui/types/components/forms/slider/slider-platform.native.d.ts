import { ControlInput } from '../../../styling/controlInput.js';
import { type MessageCatalog } from '../../../behaviors/messages/MessageProvider.js';
import { shouldRenderNativePlatform } from '../../../runtime/ports/control-mode.js';
import * as React from 'react';
import type { Slider } from './slider.parts.js';
import type { Direction, SliderProps } from './slider.types.js';
export declare const iosRangeThumbSize = 28;
export declare function useSliderPlatform(props: SliderProps, parts: {
    Thumb: React.ElementType;
    Track: React.ElementType;
    TrackActive: React.ElementType;
}): {
    platform: import("@thestralui/core/controls/platform").ExplicitNativePlatform;
    labels: (string | undefined)[];
    thumbs: {
        valueText?: string;
        hint?: string;
        labelledBy?: string;
    }[];
    locks: Set<number>;
    thumbSize: number | undefined;
    trackHeight: number | undefined;
    thumb: string | undefined;
    track: string | undefined;
    active: string | undefined;
} | null;
type SystemParts = NonNullable<ReturnType<typeof useSliderPlatform>>;
export declare function IOSRangeParts({ scope, count, systemParts, parts: { Track: SliderTrack, TrackActive: SliderActive, Thumb: SliderThumb }, }: {
    scope?: string;
    count: number;
    systemParts: SystemParts;
    parts: typeof Slider;
}): React.ReactElement | null;
export declare function renderSystemSlider({ sliderProps, systemParts, messages, composedRefs, values, disabled, min, lastTick, step, minStepsBetweenThumbs, direction, platform, snappedValue, updateValues, setValues, }: {
    sliderProps: SliderProps;
    systemParts: SystemParts;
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
export {};
//# sourceMappingURL=slider-platform.native.d.ts.map