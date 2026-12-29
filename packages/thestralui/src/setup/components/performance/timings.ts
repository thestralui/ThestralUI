import {
  measureStyle as measure,
  type StyleTiming,
} from '@thestralui/ui/performance/timings'

export {
  logPerformance,
  onRenderTiming,
  type PerformanceSample,
  type RenderTiming,
  type StyleTiming,
} from '@thestralui/ui/performance/timings'

export function readClock(): { now(): number } | undefined {
  return globalThis.performance
}

export function measureStyle<T>(
  label: string,
  onMeasure: ((sample: StyleTiming) => void) | undefined,
  resolve: () => T
): T {
  return onMeasure ? measure(readClock(), label, onMeasure, resolve) : resolve()
}
