// Both renderers implement the frame clock. Resolve the active scheduler
// at invocation so test clocks and newly mounted hosts stay observable.
export const requestFrame = (run: (time: number) => void) => requestAnimationFrame(run)
export const cancelFrame = (id: number) => cancelAnimationFrame(id)
