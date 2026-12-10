import type { ReactNode } from 'react';
export interface AppCommand {
    id: string;
    title: string;
    key: string;
    focusSearch?: boolean;
    shift?: boolean;
    enabled?: boolean;
    onPress: () => void;
}
export interface RowAction {
    title: string;
    systemImage?: string;
    destructive?: boolean;
    onPress: () => void;
}
export interface CardInteractionProps {
    children: ReactNode;
    /** Application-local identifier carried by a drag. */
    value?: string;
    onDrop?: (value: string) => void;
    onDragChange?: (dragging: boolean) => void;
    testID?: string;
}
export interface SwipeActionProps {
    /** UIKit owns row activation and swipe recognition in the same list cell. */
    onOpen?: () => void;
    label?: string;
    testID?: string;
    children: ReactNode;
    action: RowAction;
    /** The same row with a visible, keyboard-accessible action for web and Android. */
    fallback: (open?: () => void) => ReactNode;
}
//# sourceMappingURL=behaviourTypes.d.ts.map