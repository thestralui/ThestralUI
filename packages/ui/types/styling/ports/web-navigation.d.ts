import type { ComponentRef, MouseEventHandler, ForwardRefExoticComponent, ReactNode, RefAttributes, SyntheticEvent } from 'react';
import type { WindowSize } from '@thestralui/contracts/environment/viewport';
import type { StackNonStyleProps, ThestralUIElementMethods } from '../types/types.js';
import type { ViewProps, ScrollViewInstance, ScrollViewProps, TextProps } from '../types/native/index.js';
import type { TextInputProps } from '../types/native/legacy.js';
type SearchInputProps = Omit<TextInputProps, 'returnKeyType'> & {
    returnKeyType?: 'enter' | 'done' | 'go' | 'next' | 'previous' | 'search' | 'send';
};
type ElementHost = ComponentRef<'span'>;
type Host<Props, Instance = ElementHost & ThestralUIElementMethods> = ForwardRefExoticComponent<Props & RefAttributes<Instance>>;
type PressProps = Omit<ViewProps, 'children' | 'style' | 'onClickCapture'> & {
    children?: ReactNode;
    style?: ViewProps['style'] | ((state: {
        pressed: boolean;
        hovered: boolean;
        focused: boolean;
    }) => ViewProps['style']);
    disabled?: boolean | null;
    onPress?: (event: SyntheticEvent<ElementHost>) => void;
    onClickCapture?: MouseEventHandler<ElementHost>;
    onPressIn?: StackNonStyleProps['onPressIn'];
    onLongPress?: StackNonStyleProps['onLongPress'];
    onHoverIn?(): void;
    onHoverOut?(): void;
};
export declare let webNavigation: {
    readonly I18nManager: {
        readonly isRTL: boolean;
    };
    readonly normalizeColor: (color: number) => string | void;
    readonly Platform: {
        readonly OS: string;
        readonly isPad?: boolean;
        readonly Version?: number | string;
    };
    readonly StyleSheet: {
        hairlineWidth: number;
        create<const T extends {
            [K in keyof T]: object | null | undefined;
        }>(styles: T): T;
        flatten<Style>(style: Style): Style;
    };
    readonly Pressable: Host<PressProps, ElementHost>;
    readonly ScrollView: Host<ScrollViewProps, ScrollViewInstance>;
    readonly Text: Host<TextProps>;
    readonly TextInput: Host<SearchInputProps>;
    readonly View: Host<ViewProps>;
    readonly useWindowDimensions: () => WindowSize;
};
export declare let I18nManager: (typeof webNavigation)['I18nManager'];
export declare let Platform: (typeof webNavigation)['Platform'];
export declare let ScrollView: (typeof webNavigation)['ScrollView'];
export declare let StyleSheet: (typeof webNavigation)['StyleSheet'];
export declare let TextInput: (typeof webNavigation)['TextInput'];
export declare let View: (typeof webNavigation)['View'];
export declare let useWindowDimensions: (typeof webNavigation)['useWindowDimensions'];
export declare function bindStylingPortsWebNavigation(host: {
    webNavigation: typeof webNavigation;
}): void;
export declare function registerWebNavigation(install: () => void): void;
export declare function setupWebNavigation(): void;
export {};
//# sourceMappingURL=web-navigation.d.ts.map