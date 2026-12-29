import { Slot } from '@thestralui/core';
import type { ThestralUIElement } from '@thestralui/core';
import React from 'react';
type SlotProps = React.ComponentPropsWithoutRef<typeof Slot>;
interface CollectionProps extends SlotProps {
}
declare function createCollection<ItemElement extends ThestralUIElement, ItemData = {}>(name: string): readonly [{
    readonly Provider: React.FC<{
        children?: React.ReactNode;
    } & {
        scope?: any;
    }>;
    readonly Slot: import("@thestralui/compose-refs").RefComponent<ThestralUIElement | undefined, CollectionProps & {
        scope?: any;
    }>;
    readonly ItemSlot: import("@thestralui/compose-refs").RefComponent<ItemElement | undefined, ItemData & {
        children: React.ReactNode;
    } & {
        scope?: any;
    }>;
}, (scope: string) => () => ({
    ref: React.RefObject<ItemElement | undefined>;
} & ItemData)[]];
export { createCollection };
export type { CollectionProps };
//# sourceMappingURL=Collection.d.ts.map