import type { StaticConfig } from './types/types.js';
/**
 * Shared by every frontend's View. `createComponent` never mutates the config it
 * receives, so another frontend spreads this and adds its own descriptor rather
 * than touching the regular View singleton.
 */
export declare const viewStaticConfig: StaticConfig;
//# sourceMappingURL=viewStaticConfig.d.ts.map