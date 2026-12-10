import { configRevisionSymbol } from '@thestralui/style-grammar/runtime';
import type { ThestralUIInternalConfig } from '../types.js';
import type { ConfigRevisionState } from './grammarConfig.js';
export type ConfigWithRevision = ThestralUIInternalConfig & {
    [configRevisionSymbol]?: ConfigRevisionState;
};
export declare function getConfigRevisionState(config: ThestralUIInternalConfig): ConfigRevisionState;
//# sourceMappingURL=configRevisionState.d.ts.map