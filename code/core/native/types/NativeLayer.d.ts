import { type ReactNode } from "react";
type Escape = () => void;
export type NativeLayerProps = {
	layer: "inline" | "portal";
	children?: ReactNode;
	handlers?: Set<Escape>;
	onEscape?: Escape;
	containsFocus?: boolean;
	title: string;
};
/** A portal and its dismissable content share one responder. Inline layers
* have no layout box, so register their shortcut beside the existing child. */
export declare function NativeLayer({ children, layer, handlers, onEscape, containsFocus, title }: NativeLayerProps): ReactNode;
export {};

//# sourceMappingURL=NativeLayer.d.ts.map