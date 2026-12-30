import { type StyleTiming } from '@thestralui/ui/performance/timings';
export { logPerformance, onRenderTiming, type PerformanceSample, type RenderTiming, type StyleTiming, } from '@thestralui/ui/performance/timings';
export declare function readClock(): {
    now(): number;
} | undefined;
export declare function measureStyle<T>(label: string, onMeasure: ((sample: StyleTiming) => void) | undefined, resolve: () => T): T;
//# sourceMappingURL=timings.d.ts.map