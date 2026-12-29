import { configRevisionSymbol } from '../runtime/grammar.js';
import type { ThestralUIInternalConfig } from './types/types.js';
import type { ConfigRevisionState } from './grammarConfig.js';
export type ConfigWithRevision = ThestralUIInternalConfig & {
    [configRevisionSymbol]?: ConfigRevisionState;
};
export declare function getConfigRevisionState(config: ThestralUIInternalConfig): ConfigRevisionState;
//# sourceMappingURL=configRevisionState.d.ts.map