import { View } from '../../../styling/types/native-view.js';
import { type ComponentSize, type GetProps, type ThestralUIElement } from '../../../styling/types/types.js';
import { type NativeValue } from '@thestralui/core/controls/platform';
import * as React from 'react';
export type ChipProps = Omit<GetProps<typeof View>, 'size' | 'dir'> & {
    /** A unique, nonempty value identifies this chip in a TagGroup. */
    value?: string;
    selected?: boolean;
    defaultSelected?: boolean;
    onSelectedChange?: (selected: boolean) => void;
    onRemove?: () => void;
    /** Localized name formatter and visible mark for the remove action. */
    messages?: {
        removeLabel?: (name?: string | number) => string;
        removeMark?: React.ReactNode;
    };
    removeLabel?: string;
    /** Use the system filter for a text chip without a separate remove action. */
    native?: NativeValue<'mobile' | 'ios' | 'android'>;
    /** Native symbol before the label. Use icon for custom content. */
    systemImage?: string;
    /** Show a system disclosure after the label. */
    disclosure?: boolean;
    icon?: React.ReactNode;
    trailingIcon?: React.ReactNode;
    size?: ComponentSize;
    dir?: 'ltr' | 'rtl';
};
/** The same symbol and label order in a standard or custom chip surface. */
export declare function ChipContent({ icon, trailingIcon, children, }: React.PropsWithChildren<Pick<ChipProps, 'icon' | 'trailingIcon'>>): React.JSX.Element;
export declare const Chip: import("../../../runtime/refs/index.js").RefComponent<ThestralUIElement, ChipProps>;
//# sourceMappingURL=chip.parts.d.ts.map