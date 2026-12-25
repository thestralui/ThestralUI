import type { ReactElement, ReactNode, Ref } from 'react';
import type { GestureResponderEvent } from '@thestralui/react-native-types';
type Frame = {
    testID?: string;
    style?: unknown;
    onLayout?: (event: any) => void;
    ref?: Ref<any>;
};
type Interactive = Frame & {
    direction?: 'ltr' | 'rtl';
    label?: string;
    disabled?: boolean;
    onPress?: (event: any) => void;
};
export type DisclosureProps = Interactive & {
    component: 'Accordion' | 'Collapsible';
    label: string;
    expanded: boolean;
    locked?: boolean;
};
export type SystemTabsProps = Frame & {
    value: string;
    options: readonly {
        label: string;
        value: string;
        disabled?: boolean;
        testID?: string;
    }[];
    label: string;
    disabled?: boolean;
    direction?: 'ltr' | 'rtl';
    onValueChange: (value: string) => void;
    fullWidth?: boolean;
    iosSelectionStyle?: 'standard' | 'highContrast';
    typography?: object;
};
export type SystemListItemProps = Interactive & {
    title: string;
    subtitle?: string;
    image?: string;
    accessory?: 'disclosure' | 'detail' | 'checkmark' | 'none';
    checked?: boolean;
    separator?: boolean;
};
export type SystemEmptyProps = Frame & {
    accessible?: boolean;
    configuration: {
        title: string;
        description?: string;
        symbol?: string;
        symbolSize?: number;
        dark?: boolean;
        actions?: readonly {
            title: string;
            disabled?: boolean;
            testID?: string;
        }[];
    };
    onInputSize?: (event: {
        nativeEvent: {
            height: number;
        };
    }) => void;
    onActivate?: (event: GestureResponderEvent & {
        nativeEvent: {
            index: number;
        };
    }) => void;
};
export type SystemShapeProps = Frame & {
    configuration: {
        circle: boolean;
        dark?: boolean;
    };
};
export type SystemTextPlaceholderProps = Frame & {
    configuration: {
        label: string;
        dark?: boolean;
    };
};
export type SystemProgressProps = Frame & {
    value: number | null;
    label?: string;
    valueLabel?: string;
    tint?: string;
    track?: string;
    trackThickness?: number;
};
export type SystemCardProps = Frame & {
    variant: 'filled' | 'outlined' | 'elevated';
    children?: ReactNode;
};
export type SystemSeparatorProps = Frame & {
    vertical?: boolean;
    opaque?: boolean;
};
export type SystemControlFrameProps = Frame & {
    children?: ReactNode;
};
export declare function SystemControlFrame(_props: SystemControlFrameProps): ReactElement | null;
export declare function SystemProgress(_props: SystemProgressProps): ReactElement | null;
export declare function SystemDisclosure(_props: DisclosureProps): ReactElement | null;
export declare function SystemListItem(_props: SystemListItemProps): ReactElement | null;
export declare function SystemEmpty(_props: SystemEmptyProps): ReactElement | null;
export declare function SystemShape(_props: SystemShapeProps): ReactElement | null;
export declare function SystemTextPlaceholder(_props: SystemTextPlaceholderProps): ReactElement | null;
export declare function SystemSeparator(_props: SystemSeparatorProps): ReactElement | null;
export declare function SystemCard(_props: SystemCardProps): ReactElement | null;
export declare function SystemTabs(_props: SystemTabsProps): ReactElement | null;
export {};
//# sourceMappingURL=systemComponents.d.ts.map