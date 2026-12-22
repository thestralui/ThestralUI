import type { NativeControl } from "@thestralui/constants";
import { type ComponentType } from "react";
/** Declare the component once. Resolve its native registration when first mounted
* so importing a barrel does not initialize every unrelated platform integration. */
export declare function nativeControlView<Props extends object = any>(name: NativeControl): ComponentType<Props>;

//# sourceMappingURL=nativeControlView.d.ts.map