import type { ThestralUIOptions } from '@thestralui/types';
export declare function createPrecompiler(root: string, buildOptions: ThestralUIOptions, hostVersion: string): {
    prepareTarget: (target: 'web' | 'native') => Promise<void>;
    compileTarget: (target: 'web' | 'native', sourcePath: string, source: string) => Promise<import("@thestralui/static").CompilerResult>;
};
//# sourceMappingURL=precompile.d.ts.map