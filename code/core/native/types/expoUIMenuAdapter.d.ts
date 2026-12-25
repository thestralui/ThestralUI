import type { ComponentType, ReactNode } from "react";
import type { NativeMenuAdapter } from "./nativeMenuState.js";
export type ExpoMenuAction = {
	id: string;
	title: string;
	image?: unknown;
	symbol?: {
		name: string;
		weight?: string;
		scale?: "small" | "medium" | "large";
		hierarchicalColor?: string;
		paletteColors?: string[];
	};
	radio?: boolean;
	state?: "on" | "off" | "mixed";
	preventCloseOnSelect?: boolean;
	attributes?: {
		destructive?: boolean;
		disabled?: boolean;
		hidden?: boolean;
	};
	subactions?: ExpoMenuAction[];
	open?: boolean;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
	displayInline?: boolean;
};
export type ExpoMenuViewProps = {
	actions: ExpoMenuAction[];
	submenuPath?: string[];
	onSubmenuChange?: (event: {
		nativeEvent: {
			path: string[];
		};
	}) => void;
	open?: boolean;
	defaultOpen?: boolean;
	dir?: "ltr" | "rtl";
	colorScheme?: "light" | "dark";
	title?: string;
	shouldOpenOnLongPress?: boolean;
	preview?: ReactNode;
	triggerStyle?: import("react-native").ViewProps["style"];
	onPressAction?: (event: {
		nativeEvent: {
			event: string;
		};
	}) => void;
	onOpenMenu?: () => void;
	onCloseMenu?: () => void;
	children?: ReactNode;
};
export type ExpoUIMenuAdapterOptions = {
	MenuView: ComponentType<any>;
};
export declare function createExpoUIMenuAdapter({ MenuView }: ExpoUIMenuAdapterOptions): NativeMenuAdapter;

//# sourceMappingURL=expoUIMenuAdapter.d.ts.map