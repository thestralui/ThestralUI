import { type ThestralUIElement } from '@thestralui/core';
import type { RovingFocusGroupProps, RovingFocusItemProps } from './RovingFocusGroup.js';
type Scoped = {
    __scopeRovingFocusGroup?: string;
};
declare const RovingFocusGroupItem: import("@thestralui/core").RefComponent<ThestralUIElement, RovingFocusItemProps & Scoped>;
declare const RovingFocusGroup: import("@thestralui/helpers").Combined<import("@thestralui/core").RefComponent<ThestralUIElement, RovingFocusGroupProps & Scoped>, {
    Item: import("@thestralui/core").RefComponent<ThestralUIElement, RovingFocusItemProps & Scoped>;
}>;
declare const createRovingFocusGroupScope: () => () => {};
export { RovingFocusGroup, RovingFocusGroupItem, createRovingFocusGroupScope };
export type { RovingFocusGroupProps, RovingFocusItemProps };
//# sourceMappingURL=RovingFocusGroup.native.d.ts.map