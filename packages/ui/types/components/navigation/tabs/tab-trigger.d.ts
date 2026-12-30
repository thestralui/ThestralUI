import * as React from 'react';
export type TabsActivationMode = 'automatic' | 'manual';
export type TabsOrientation = 'horizontal' | 'vertical';
export type Direction = 'ltr' | 'rtl';
export declare function makeTriggerId(baseId: string, value: string): string;
export declare function makeContentId(baseId: string, value: string): string;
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
export declare function hasModifier(event?: Partial<Pick<React.KeyboardEvent, 'ctrlKey' | 'shiftKey' | 'altKey' | 'metaKey'>>): boolean | undefined;
type KeyboardNavigation = {
    props(active: boolean): {
        tabIndex: 0 | -1;
        ref: (node: unknown) => void;
    };
    moveFocus(event: React.KeyboardEvent, dir?: Direction): void;
};
export declare function useTabActivation(isWeb: boolean, props: UseTabProps, navigation?: KeyboardNavigation): {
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
        onPress: (event?: TabPressEvent) => void;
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
export declare function tabContent(web: boolean, props: UseTabContentProps): {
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
export {};
//# sourceMappingURL=tab-trigger.d.ts.map