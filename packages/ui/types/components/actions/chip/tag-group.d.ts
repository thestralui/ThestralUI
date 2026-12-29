import { View } from '../../../styling/types/native-view.js';
import { type ComponentSize, type GetProps, type ThestralUIElement } from '../../../styling/types/types.js';
import * as React from 'react';
type GroupProps = Omit<GetProps<typeof View>, 'size' | 'dir'> & {
    dir?: 'ltr' | 'rtl';
    size?: ComponentSize;
    disabled?: boolean;
    onRemove?: (value: string) => void;
};
export type TagGroupProps = GroupProps & ({
    type: 'single';
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
} | {
    type?: 'multiple';
    value?: string[];
    defaultValue?: string[];
    onValueChange?: (value: string[]) => void;
});
type GroupContext = {
    size?: ComponentSize;
    disabled: boolean;
    selection: string | string[];
    changeSelection(value: string, selected: boolean): void;
    onRemove?: (value: string) => void;
    register(id: string, node: React.ComponentRef<'span'>): () => void;
};
export declare const TagGroupContext: React.Context<GroupContext | null>;
export declare const TagGroup: import("../../../runtime/refs/index.js").RefComponent<ThestralUIElement, TagGroupProps>;
export {};
//# sourceMappingURL=tag-group.d.ts.map