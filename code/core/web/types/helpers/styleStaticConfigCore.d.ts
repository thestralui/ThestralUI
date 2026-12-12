import type { StaticConfig, ThestralUIInternalConfig } from '../types.js';
import type { createStylePiece } from '../style.js';
import type { StyleStaticConfig } from './styleStaticConfig.js';
export declare function resolveStyleStaticConfig(staticConfig: StaticConfig, conf: ThestralUIInternalConfig, revision: number, validStyles: Readonly<Record<string, boolean>>, makePiece: typeof createStylePiece): StyleStaticConfig;
//# sourceMappingURL=styleStaticConfigCore.d.ts.map