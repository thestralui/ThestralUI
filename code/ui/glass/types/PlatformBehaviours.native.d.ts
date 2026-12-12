import type { PropsWithChildren } from 'react';
import type { AppCommand, CardInteractionProps, SwipeActionProps } from './behaviourTypes.js';
export declare function CardInteraction({ children, value, onDrop, onDragChange, testID, }: CardInteractionProps): import("react").JSX.Element;
export declare function SwipeActionRow({ children, action, fallback, onOpen, label, testID, }: SwipeActionProps): import("react").JSX.Element;
export declare function CommandScope({ children, commands, }: PropsWithChildren<{
    commands: readonly AppCommand[];
}>): import("react").JSX.Element;
export declare function useUndoHistory(): {
    history: import("./undoHistory.js").UndoHistory;
    canUndo: boolean;
    canRedo: boolean;
};
export declare function usePullToRefresh(reload?: () => Promise<void>): import("react").JSX.Element | undefined;
//# sourceMappingURL=PlatformBehaviours.native.d.ts.map