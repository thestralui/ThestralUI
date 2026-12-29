import { type UseTabContentProps, type Direction, type TabsOrientation, type TabsActivationMode, type UseTabProps } from './tab-trigger.js';
import * as React from 'react';
export { type Direction, type TabsOrientation, type TabsActivationMode, type TabPressEvent, type UseTabProps, type UseTabContentProps, } from './tab-trigger.js';
export interface UseTabsProps {
    /** The value for the selected tab, if controlled */
    value?: string;
    /** The value of the tab to select by default, if uncontrolled */
    defaultValue?: string;
    /** A function called when a new tab is selected */
    onValueChange?: (value: string) => void;
    /**
     * The orientation the tabs are laid out.
     * @defaultValue horizontal
     */
    orientation?: TabsOrientation;
    /** The direction of navigation between tab triggers. */
    dir?: Direction;
    /**
     * Whether a tab is activated automatically (on focus) or manually (on press/enter).
     * Automatic activation is web-only; native always activates manually.
     * @defaultValue automatic
     */
    activationMode?: TabsActivationMode;
}
export declare function useTabs(props?: UseTabsProps): {
    value: string;
    setValue: import("../../../hooks/use-controllable-state/index.js").ControllableStateSetter<string, import("../../../styling/eventDetails.js").ThestralUIChangeEventDetails>;
    baseId: string;
    direction: "ltr" | "rtl";
    directionOverride: ("ltr" | "rtl") | undefined;
    orientation: TabsOrientation;
    activationMode: TabsActivationMode;
    triggersCount: number;
    registerTrigger: () => void;
    unregisterTrigger: () => void;
    tabsProps: {
        'data-orientation': TabsOrientation;
    };
};
export interface UseTabsListProps {
    orientation?: TabsOrientation;
    /** Disables every trigger in the list. */
    disabled?: boolean;
}
export declare function useTabsList(props: UseTabsListProps): {
    listProps: {
        role: 'tablist';
        'aria-orientation': TabsOrientation;
        'aria-disabled': true | undefined;
        'data-orientation': TabsOrientation;
        pointerEvents?: "none" | undefined;
        'data-disabled': "" | undefined;
    };
};
export declare function useTab(props: UseTabProps): {
    isSelected: boolean;
    triggerId: string;
    contentId: string;
    tabProps: {
        tabIndex?: -1 | 0 | undefined;
        ref?: ((node: unknown) => void) | undefined;
        role: 'tab';
        id: string;
        'aria-selected': boolean;
        'aria-controls': string;
        'data-state': "active" | "inactive";
        'data-disabled': "" | undefined;
        disabled: boolean;
        onPress: (event?: import("./tab-trigger.js").TabPressEvent) => void;
        onKeyDown?: ((event: React.KeyboardEvent | {
            nativeEvent: unknown;
        }) => void) | undefined;
        onFocus?: ((event?: unknown) => void) | undefined;
    };
};
export declare function useTabContent(props: UseTabContentProps): {
    isSelected: boolean;
    shouldMount: boolean;
    contentProps: {
        role: 'tabpanel';
        id: string;
        'aria-labelledby': string;
        'data-state': "active" | "inactive";
        'data-orientation': TabsOrientation;
        hidden: boolean;
        tabIndex: number;
    };
};
//# sourceMappingURL=use-tabs.d.ts.map