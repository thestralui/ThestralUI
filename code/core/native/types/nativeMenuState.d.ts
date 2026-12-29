import type { ComponentType } from "react";
export type NativeMenuModule = import("./menuTypes.js").NativeMenuModule<ComponentType<any>>;
export type NativeMenuAdapter = import("./menuTypes.js").NativeMenuAdapter<ComponentType<any>>;
/**
* Registers the native menu implementation for this runtime. Re-registering the same
* named adapter supports fast refresh; registering a different adapter throws.
*/
export declare function registerNativeMenuAdapter(adapter: NativeMenuAdapter): void;
export declare function setupNativeMenu(peer: string, load: () => NativeMenuAdapter | null): void;
export declare function getNativeMenuAdapter(): NativeMenuAdapter | null;
export declare function usesNativeMenus(): boolean;
export declare function requireNativeMenu(name: "Menu" | "ContextMenuRoot"): NativeMenuModule | null;

//# sourceMappingURL=nativeMenuState.d.ts.map