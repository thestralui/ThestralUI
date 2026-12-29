import { type CancellationSignal } from '../../runtime/cancellation.js';
type Cleanup = () => void;
type AsyncEffectCallback = (signal: CancellationSignal, ...deps: any[]) => Promise<Cleanup | void> | void;
export declare function useAsyncEffect(cb: AsyncEffectCallback, deps?: any[]): void;
export declare function useAsyncLayoutEffect(cb: AsyncEffectCallback, deps?: any[]): void;
export declare function useAsyncEffectOfType(type: Function, cb: AsyncEffectCallback, deps?: any[]): void;
export {};
//# sourceMappingURL=index.d.ts.map