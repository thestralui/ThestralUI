import * as React from 'react';
export type TabsActivationMode = 'automatic' | 'manual';
export type TabsOrientation = 'horizontal' | 'vertical';
export type Direction = 'ltr' | 'rtl';
export declare function makeTriggerId(baseId: string, value: string): string;
export declare function makeContentId(baseId: string, value: string): string;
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
    setValue: import("@thestralui/use-controllable-state").ControllableStateSetter<string, import("@thestralui/web").ThestralUIChangeEventDetails>;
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
/** Pointer and cancellation fields used by headless tab handlers. */
export type TabPressEvent = {
    nativeEvent?: unknown;
    button?: number;
    ctrlKey?: boolean;
    defaultPrevented?: boolean;
    isDefaultPrevented?: () => boolean;
    isCanceled?: boolean;
};
export interface UseTabProps {
    baseId: string;
    /** The value this trigger selects. */
    value: string;
    /** The currently selected value. */
    selectedValue?: string;
    disabled?: boolean;
    activationMode?: TabsActivationMode;
    onChange: (value: string) => void;
    /** Disable when an enclosing roving focus group owns keyboard navigation. */
    keyboardNavigation?: boolean;
    dir?: Direction;
}
export declare function useTab(props: UseTabProps): {
    isSelected: boolean;
    triggerId: string;
    contentId: string;
    tabProps: {
        role: 'tab';
        id: string;
        'aria-selected': boolean;
        'aria-controls': string;
        'data-state': "active" | "inactive";
        'data-disabled': "" | undefined;
        disabled: boolean;
        onPress: (event?: TabPressEvent) => void;
        tabIndex?: -1 | 0 | undefined;
        ref?: ((node: unknown) => void) | undefined;
        onKeyDown?: ((event: React.KeyboardEvent | {
            nativeEvent: unknown;
        }) => void) | undefined;
        onFocus?: ((event?: unknown) => void) | undefined;
    };
};
export interface UseTabContentProps {
    baseId: string;
    /** The value that selects this content. */
    value: string;
    /** The currently selected value. */
    selectedValue?: string;
    orientation?: TabsOrientation;
    /** Mounts the content even when its value is not selected. */
    forceMount?: boolean;
}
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
//# sourceMappingURL=useTabs.d.ts.map