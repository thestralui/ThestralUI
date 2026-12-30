import type { CancellationSignal } from '../cancellation.js';
export declare let idle: (signal: CancellationSignal, options: {
    min?: number;
    max?: number;
}) => Promise<void>;
export declare function bindRuntimeOverlayIdle(host: {
    idle: typeof idle;
}): void;
//# sourceMappingURL=idle.d.ts.map