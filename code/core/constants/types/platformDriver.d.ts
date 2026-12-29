import type { PlatformDriver } from "./contracts/pointer.js";
export type { PlatformDriverPseudoState, PlatformDriver } from "./contracts/pointer.js";
/** register the renderer platform driver — call once at app setup, before render. */
export declare function setupPlatformDriver(driver: PlatformDriver): void;
export declare function getPlatformDriver(): PlatformDriver | null;

//# sourceMappingURL=platformDriver.d.ts.map