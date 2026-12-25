import type { PropsWithChildren } from 'react';
import type { AppCommand, CardInteractionProps, ReaderRevealGroupProps, SwipeActionProps } from './behaviourTypes.js';
/** Reveal a fitting rail and caption together on fresh Android reader focus. */
export declare function ReaderRevealGroup({ children, revealFromStart, keepRowsVisible, }: ReaderRevealGroupProps): import("react").JSX.Element;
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
export declare function usePullToRefresh(reload?: () => Promise<void>, onRefreshError?: (error: unknown) => void): import("react").JSX.Element | undefined;
//# sourceMappingURL=PlatformBehaviours.native.d.ts.map