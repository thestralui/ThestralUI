import { type FrameDrop } from '@thestralui/ui/performance/frames';
export type { FrameDrop } from '@thestralui/ui/performance/frames';
/** Estimate missed JS animation frames during a caller-owned observation window. */
export declare function startFrameObserver(onDrop: (event: FrameDrop) => void, frameBudgetMs?: number): () => void;
//# sourceMappingURL=frames.d.ts.map