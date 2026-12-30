import type { ComponentRef, HTMLProps, RefObject, SyntheticEvent } from 'react';
import type { FloatingEvents } from './createFloatingEvents.js';
import type { PopupTriggerMap } from './positioning.js';
export type Host = ComponentRef<'span'>;
export type Anchor = NonNullable<ReturnType<Host['querySelector']>>;
type NativeEvent = SyntheticEvent['nativeEvent'];
export type OpenChangeReason = 'hover' | 'focus' | 'click' | 'dismiss' | 'list-navigation' | 'escape-key' | 'reference-press' | 'safe-polygon';
export type Delay = number | {
    open?: number;
    close?: number;
};
export type Targets = {
    reference: Anchor;
    floating: Host;
    domReference: Anchor;
};
export interface FloatingInteractionContext {
    open: boolean;
    onOpenChange(open: boolean, event?: NativeEvent, reason?: OpenChangeReason): void;
    refs: {
        [K in keyof Targets]: RefObject<Targets[K] | null>;
    };
    elements: {
        [K in keyof Targets]: Targets[K] | null;
    };
    dataRef: RefObject<{
        openEvent?: NativeEvent;
        placement?: string;
        typing?: boolean;
    }>;
    events?: FloatingEvents;
    triggerElements?: PopupTriggerMap;
    handleCloseActiveRef?: RefObject<boolean>;
}
export type ElementProps = {
    reference?: HTMLProps<Anchor>;
    floating?: HTMLProps<Host>;
    item?: HTMLProps<Host> | ((props: {
        active?: boolean;
        selected?: boolean;
    }) => HTMLProps<Host>);
};
export interface UseRoleProps {
    enabled?: boolean;
    role?: 'dialog' | 'tooltip' | 'alertdialog' | 'menu' | 'listbox' | 'grid' | 'tree' | 'select' | 'combobox' | 'label';
}
export {};
//# sourceMappingURL=interaction-types.d.ts.map