import type { Layers } from "./contracts/layers.js";
import { type RefObject } from "react";
export declare const lockScroll: Layers<HTMLTemplateElement>["lockScroll"];
export declare function useDisableBodyScroll(enabled: boolean): {
	start: RefObject<HTMLTemplateElement | null>;
	end: RefObject<HTMLTemplateElement | null>;
};

//# sourceMappingURL=useDisableScroll.d.ts.map