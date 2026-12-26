import type { ThestralUIOptions, ThestralUIProjectInfo } from '@thestralui/static';
import type { CLIResolvedOptions, CLIUserOptions } from '@thestralui/types';
export declare function getOptions({ root, tsconfigPath, thestraluiOptions, host, debug, loadThestralUIOptions, }?: Partial<CLIUserOptions>): Promise<CLIResolvedOptions>;
export declare const loadThestralUI: (opts: Partial<ThestralUIOptions>) => Promise<ThestralUIProjectInfo | null>;
//# sourceMappingURL=utils.d.ts.map