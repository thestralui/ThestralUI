export { encodeMenuItems } from './menu-items.js';
type MenuHost = {
    platform: string;
    modules: {
        ThestralGlass?: {
            resolveMenuItems(request: string, items: readonly object[]): Promise<void>;
        };
        ThestralMaterialControls?: {
            resolveMenuItems(request: string, items: string): Promise<void>;
        };
        ThestralMaterial?: {
            prepareMenuReturn?(anchorID: string): Promise<void>;
        };
    };
};
export declare function resolveMenuRequest({ platform, modules }: MenuHost, request: string, items: readonly object[]): Promise<void> | undefined;
export declare function prepareMenuReturn({ modules }: MenuHost, anchorID: string): void;
//# sourceMappingURL=menu-requests.d.ts.map