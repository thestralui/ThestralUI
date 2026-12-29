import type { ProfilerOnRenderCallback } from 'react';
import type { FrameDrop } from './observeFrames.js';
export type RenderTiming = {
    kind: 'render';
    label: string;
    phase: Parameters<ProfilerOnRenderCallback>[1];
    startTime: number;
    commitTime: number;
    duration: number;
};
export type StyleTiming = {
    kind: 'style';
    label: string;
    startTime: number;
    duration: number;
};
export type PerformanceSample = RenderTiming | StyleTiming | FrameDrop;
export declare function deliver<T>(onMeasure: (sample: T) => void, sample: T): void;
/** Adapts React's committed subtree render timings to the RUM callback. */
export declare function onRenderTiming(onMeasure: (sample: RenderTiming) => void): ProfilerOnRenderCallback;
/** Measures one successful synchronous invocation of an application style resolver. */
export declare function measureStyle<T>(clock: MonotonicClock | undefined, label: string, onMeasure: (sample: StyleTiming) => void, resolve: () => T): T;
interface MonotonicClock {
    now(): number;
}
export declare function startStyleTiming(clock: MonotonicClock | undefined, label: string): (() => StyleTiming) | undefined;
/** Pass as the sink for a local development trace. */
export declare function logPerformance(sample: PerformanceSample): void;
export {};
//# sourceMappingURL=measurements.d.ts.map