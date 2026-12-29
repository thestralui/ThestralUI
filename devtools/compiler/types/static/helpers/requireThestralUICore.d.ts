import type { ThestralUIPlatform } from '../types.js';
export declare function requireThestralUICore(platform: ThestralUIPlatform, ogRequire?: Function): typeof import('thestralui/styling');
/**
 * ESM build of thestralui/styling, resolved as an ESM bundle in `dir` resolves it.
 * A separate instance from `requireThestralUICore`'s CJS build.
 */
export declare function importThestralUICoreFrom(dir: string, platform: ThestralUIPlatform): Promise<typeof import('thestralui/styling')>;
//# sourceMappingURL=requireThestralUICore.d.ts.map