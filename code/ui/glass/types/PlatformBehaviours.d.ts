import type { CardInteractionProps } from './behaviourTypes.js';
export declare const ReaderRevealGroup: ({ children, revealFromStart, keepRowsVisible, }: import("./ReaderRevealGroup.js").ReaderRevealGroupProps) => import("react").JSX.Element;
export declare const SwipeActionRow: ({ children, action, fallback, onOpen, label, testID, }: import("./gestureTypes.js").SwipeActionProps) => import("react").JSX.Element;
export declare function CardInteraction({ children, value, testID, onDragChange, onDrop, }: CardInteractionProps): import("react").JSX.Element;
export declare const CommandScope: ({ children, commands, }: import("react").PropsWithChildren<{
    commands: readonly import("./CommandScope.js").AppCommand[];
}>) => import("react").JSX.Element;
export declare function useUndoHistory(): {
    history: import("./undoHistory.js").UndoHistory;
    canUndo: boolean;
    canRedo: boolean;
};
export declare function usePullToRefresh(_reload?: () => Promise<void>, _onRefreshError?: (error: unknown) => void): undefined;
//# sourceMappingURL=PlatformBehaviours.d.ts.map