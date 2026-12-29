import { View, type ComponentSize, type GetProps, type ThestralUIElement } from '@thestralui/core';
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
export declare const TagGroup: import("@thestralui/core").RefComponent<ThestralUIElement, TagGroupProps>;
export {};
//# sourceMappingURL=TagGroup.d.ts.map