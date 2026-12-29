import type { GetStyleState } from './types/types.js';
import type { ConfigRevisionState } from './grammarConfig.js';
export declare function createConfiguredValueResolver(grammar: ConfigRevisionState): (state: GetStyleState, property: string, raw: string, embedded?: boolean, nativeColors?: Map<string, unknown>) => any;
//# sourceMappingURL=configuredValue.d.ts.map