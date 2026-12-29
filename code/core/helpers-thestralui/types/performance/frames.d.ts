import { type FrameDrop } from './observeFrames.js';
export type { FrameDrop } from './observeFrames.js';
/** Estimate missed JS animation frames during a caller-owned observation window. */
export declare function startFrameObserver(onDrop: (event: FrameDrop) => void, frameBudgetMs?: number): () => void;
//# sourceMappingURL=frames.d.ts.map