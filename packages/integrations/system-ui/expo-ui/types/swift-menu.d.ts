import type { ComponentType } from 'react';
import type { ExpoMenuViewProps } from './menu.js';
type SwiftUIModule = {
    Button: ComponentType<any>;
    Image?: ComponentType<any>;
    Label?: ComponentType<any>;
    ContextMenu: ComponentType<any> & {
        Trigger: ComponentType<any>;
        Items: ComponentType<any>;
        Preview?: ComponentType<any>;
    };
    Host: ComponentType<any>;
    Menu: ComponentType<any>;
    RNHostView: ComponentType<any>;
    Section: ComponentType<any>;
    Toggle: ComponentType<any>;
};
type SwiftUIModifiersModule = {
    disabled: (value: boolean) => unknown;
    accessibilityHidden?: (hidden: boolean) => unknown;
    imageScale?: (scale: string) => unknown;
    font?: (props: {
        weight: string;
    }) => unknown;
    foregroundStyle?: (color: string) => unknown;
    menuActionDismissBehavior?: (value: 'disabled') => unknown;
};
export declare function createSwiftMenu({ swiftUI, modifiers, }: {
    swiftUI: SwiftUIModule;
    modifiers: SwiftUIModifiersModule;
}, resolveMenuAsset: (id: number) => {
    uri: string;
} | undefined): ComponentType<ExpoMenuViewProps>;
export {};
//# sourceMappingURL=swift-menu.d.ts.map