import type { Frames } from '@thestralui/contracts/environment/frames';
export type FrameDrop = {
    kind: 'frame-drop';
    startTime: number;
    duration: number;
    droppedFrames: number;
};
/** Estimate missed JS animation frames during a caller-owned observation window. */
export declare function observeFrames(readFrames: () => Frames | undefined, onDrop: (event: FrameDrop) => void, frameBudgetMs?: number): () => void;
//# sourceMappingURL=frames.d.ts.map