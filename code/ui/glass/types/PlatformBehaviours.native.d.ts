import type { CardInteractionProps } from './behaviourTypes.js';
export declare const SwipeActionRow: ({ children, action, fallback, onOpen, label, testID, }: import("./gestureTypes.js").SwipeActionProps) => import("react").JSX.Element;
export declare const CommandScope: ({ children, commands, }: import("react").PropsWithChildren<{
    commands: readonly import("./CommandScope.js").AppCommand[];
}>) => import("react").JSX.Element;
export declare const ReaderRevealGroup: ({ children, revealFromStart, keepRowsVisible, }: import("./ReaderRevealGroup.js").ReaderRevealGroupProps) => import("react").JSX.Element;
export declare function CardInteraction({ children, value, onDrop, onDragChange, testID, }: CardInteractionProps): import("react").JSX.Element;
export declare function useUndoHistory(): {
    history: import("./undoHistory.js").UndoHistory;
    canUndo: boolean;
    canRedo: boolean;
};
export { usePullToRefresh } from './pullToRefresh.native.js';
//# sourceMappingURL=PlatformBehaviours.native.d.ts.map