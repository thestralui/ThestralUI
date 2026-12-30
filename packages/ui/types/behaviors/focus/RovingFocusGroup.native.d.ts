import { type ThestralUIElement } from '../../styling/types/types.js';
import type { RovingFocusGroupProps, RovingFocusItemProps } from './RovingFocusGroup.js';
type Scoped = {
    __scopeRovingFocusGroup?: string;
};
declare const RovingFocusGroupItem: import("../../runtime/refs/index.js").RefComponent<ThestralUIElement, RovingFocusItemProps & Scoped>;
declare const RovingFocusGroup: import("../../styling/withStaticProperties.js").Combined<import("../../runtime/refs/index.js").RefComponent<ThestralUIElement, RovingFocusGroupProps & Scoped>, {
    Item: import("../../runtime/refs/index.js").RefComponent<ThestralUIElement, RovingFocusItemProps & Scoped>;
}>;
export { RovingFocusGroup, RovingFocusGroupItem };
export type { RovingFocusGroupProps, RovingFocusItemProps };
//# sourceMappingURL=RovingFocusGroup.native.d.ts.map