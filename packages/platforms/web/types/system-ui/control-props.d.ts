import type { ComponentProps, ReactNode } from 'react';
import type { compatScrollEvent } from '../rendering/ScrollView/scroll-host.js';
import type * as Browser from '../react-native-compat/index.js';
type Accessibility = {
    id?: string;
    accessibilityState?: {
        disabled?: boolean;
        selected?: boolean;
        expanded?: boolean;
        checked?: boolean | 'mixed';
        busy?: boolean;
    };
    'aria-disabled'?: boolean;
};
export type ViewProps = ComponentProps<typeof Browser.View> & Accessibility;
export type PressableProps = ComponentProps<typeof Browser.Pressable> & Accessibility;
export type ScrollViewProps = {
    children?: ReactNode;
    centerContent?: boolean;
    contentContainerStyle?: ViewProps['style'];
    horizontal?: boolean;
    onContentSizeChange?(width: number, height: number): void;
    onScroll?(event: ReturnType<typeof compatScrollEvent>): void;
    pagingEnabled?: boolean;
    scrollEnabled?: boolean;
    scrollEventThrottle?: number;
    showsHorizontalScrollIndicator?: boolean;
    showsVerticalScrollIndicator?: boolean;
    stickyHeaderIndices?: number[];
};
export type ImageProps = ComponentProps<typeof Browser.Image>;
export type SwitchProps = ViewProps & {
    value?: boolean;
    disabled?: boolean;
    onValueChange?(checked: boolean): void;
    trackColor?: {
        true?: string;
        false?: string;
    };
    thumbColor?: string;
};
export {};
//# sourceMappingURL=control-props.d.ts.map