import type { ThestralUIOptions } from '../config.js';
export declare function createPrecompiler(root: string, buildOptions: ThestralUIOptions, hostVersion: string): {
    prepareTarget: (target: 'web' | 'native') => Promise<void>;
    compileTarget: (target: 'web' | 'native', sourcePath: string, source: string) => Promise<import("../static/index.js").CompilerResult>;
};
//# sourceMappingURL=precompile.d.ts.map