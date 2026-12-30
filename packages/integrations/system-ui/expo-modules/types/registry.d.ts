import type { ControlSnapshot } from '@thestralui/contracts/system-ui/controls';
export declare const expoModules: {
    readonly ui: 'ExpoUI';
    readonly glass: 'ExpoGlassEffect';
    readonly blur: 'ExpoBlur';
};
export declare function snapshotControls(registered: readonly string[], platform: ControlSnapshot<unknown>['platform'], osVersion: number | string, registry?: Record<string, any>, isPad?: boolean): ControlSnapshot<any>;
export declare function createViewLookup(getViewConfig?: (module: string, view: string) => unknown): ((module: string, view: string) => boolean) | undefined;
export declare function missingRegistration(modules: Readonly<Record<string, any>>, entry: {
    module: string;
    view?: string;
    method?: string;
}, viewExists?: (module: string, view: string) => boolean): string | undefined;
//# sourceMappingURL=registry.d.ts.map