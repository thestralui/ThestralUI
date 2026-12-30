import type { ThestralUIOptions, ThestralUIProjectInfo } from '@thestralui/compiler';
import type { CLIResolvedOptions, CLIUserOptions } from '@thestralui/compiler/config';
export declare function getOptions({ root, tsconfigPath, thestraluiOptions, host, debug, loadThestralUIOptions, }?: Partial<CLIUserOptions>): Promise<CLIResolvedOptions>;
export declare const loadThestralUI: (opts: Partial<ThestralUIOptions>) => Promise<ThestralUIProjectInfo | null>;
//# sourceMappingURL=utils.d.ts.map