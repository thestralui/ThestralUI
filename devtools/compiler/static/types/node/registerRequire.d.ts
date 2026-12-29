import type { ThestralUIPlatform } from '../types.js';
export declare const getNameToPaths: () => {};
export declare function setRequireResult(name: string, result: any): void;
export declare function requireNativeEvaluationModule(modulePath: string, nativePlatform?: 'ios' | 'android' | 'macos'): any;
export declare function registerRequire(platform: ThestralUIPlatform, { ignoredModules, nativePlatform, }?: {
    ignoredModules?: string[];
    nativePlatform?: 'ios' | 'android' | 'macos';
}): {
    thestraluiRequire: (this: any, path: string) => any;
    unregister: () => void;
};
//# sourceMappingURL=registerRequire.d.ts.map