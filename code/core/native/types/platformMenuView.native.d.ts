import React, { type ComponentType } from "react";
import type { ExpoMenuViewProps } from "./expoUIMenuAdapter.js";
type MenuHandle = {
	show(): void;
};
export declare function platformMenuView(MenuView: ComponentType<ExpoMenuViewProps & {
	ref?: React.Ref<MenuHandle>;
}>): ComponentType<ExpoMenuViewProps>;
export {};

//# sourceMappingURL=platformMenuView.native.d.ts.map