import type { StaticConfig, ThestralUIInternalConfig } from './types/types.js';
import type { MakeStylePiece } from './style.js';
import type { StyleStaticConfig } from './styleStaticConfig.js';
export declare function resolveStyleStaticConfig(staticConfig: StaticConfig, conf: ThestralUIInternalConfig, cache: WeakMap<StaticConfig, StyleStaticConfig>, validStyles: Readonly<Record<string, boolean>>, makePiece: MakeStylePiece): StyleStaticConfig;
//# sourceMappingURL=styleStaticConfigCore.d.ts.map