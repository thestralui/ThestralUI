import React from "react";
import type { ExpoMenuViewProps } from "./expoUIMenuAdapter.js";
type MenuColors = {
	systemLabel: string;
	systemSecondaryLabel: string;
	systemSecondarySurface: string;
};
type ComposeMenuProps = ExpoMenuViewProps & {
	ref?: React.Ref<{
		show(): void;
	}>;
};
export declare function createComposeMenu(compose: typeof import("@expo/ui/jetpack-compose"), systemColors: (dark: boolean) => MenuColors, modifiers?: Pick<typeof import("@expo/ui/jetpack-compose/modifiers"), "toggleable" | "selectableGroup">): React.ComponentType<ComposeMenuProps>;
export {};

//# sourceMappingURL=expoComposeMenu.native.d.ts.map