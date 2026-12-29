import type { LinkHandle, RegistryStats, ViewSlots, ViewStateSnapshot } from './types.js';
import type { NativeStyleEngine } from '@thestralui/contracts/styling/mounted-styles';
export interface NativeRegistry extends NativeStyleEngine {
    isAvailable(): boolean;
    getStats(): RegistryStats;
    getViewState(id: number): ViewStateSnapshot | null;
    link(ref: unknown, table: ViewSlots | number, scopeId?: string, commitNow?: boolean): LinkHandle | null;
}
export declare function createNativeRegistry(): NativeRegistry;
//# sourceMappingURL=engine.native.d.ts.map