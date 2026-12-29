import type { ReactNode } from 'react';
export interface RowAction {
    title: string;
    systemImage?: string;
    destructive?: boolean;
    onPress: () => void;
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