import { type CancellationSignal, type bindRuntimeCancellation } from '../../runtime/cancellation.js';
type CancellationHost = Parameters<typeof bindRuntimeCancellation>[0];
type Cleanup = () => void;
export type AsyncEffectCallback = (signal: CancellationSignal, ...deps: any[]) => Promise<Cleanup | void> | void;
export declare function useAsyncEffect(cb: AsyncEffectCallback, deps?: any[]): void;
export declare function useAsyncLayoutEffect(cb: AsyncEffectCallback, deps?: any[]): void;
export declare function useAsyncEffectOfType(type: Function, cb: AsyncEffectCallback, deps?: any[]): void;
export declare function createAsyncEffect(host: CancellationHost): (type: Function, cb: AsyncEffectCallback, deps: any[]) => void;
export {};
//# sourceMappingURL=index.d.ts.map