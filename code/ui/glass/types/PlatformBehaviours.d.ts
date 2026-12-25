import type { PropsWithChildren } from 'react';
import type { AppCommand, CardInteractionProps, ReaderRevealGroupProps, SwipeActionProps } from './behaviourTypes.js';
/** Reveal a fitting rail and caption together on fresh Android reader focus. */
export declare function ReaderRevealGroup({ children }: ReaderRevealGroupProps): import("react").JSX.Element;
export declare function CardInteraction({ children, value, testID, onDragChange, onDrop, }: CardInteractionProps): import("react").JSX.Element;
export declare function SwipeActionRow({ fallback, onOpen }: SwipeActionProps): import("react").JSX.Element;
export declare function CommandScope({ children, commands, }: PropsWithChildren<{
    commands: readonly AppCommand[];
}>): import("react").JSX.Element;
export declare function useUndoHistory(): {
    history: import("./undoHistory.js").UndoHistory;
    canUndo: boolean;
    canRedo: boolean;
};
export declare function usePullToRefresh(_reload?: () => Promise<void>, _onRefreshError?: (error: unknown) => void): undefined;
//# sourceMappingURL=PlatformBehaviours.d.ts.map