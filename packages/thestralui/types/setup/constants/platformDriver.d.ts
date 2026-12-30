import type { PlatformDriver } from '@thestralui/contracts/input/pointer';
export type { PlatformDriverPseudoState, PlatformDriver, } from '@thestralui/contracts/input/pointer';
/** register the renderer platform driver — call once at app setup, before render. */
export declare function setupPlatformDriver(driver: PlatformDriver): void;
export declare function getPlatformDriver(): PlatformDriver | null;
//# sourceMappingURL=platformDriver.d.ts.map