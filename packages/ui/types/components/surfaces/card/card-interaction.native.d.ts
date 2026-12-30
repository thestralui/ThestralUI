import type { CardInteractionProps } from './card-interaction.types.js';
export declare const SwipeActionRow: ({ children, action, fallback, onOpen, label, testID, }: import("../../../behaviors/gestures/behaviourTypes.js").SwipeActionProps) => import("react").JSX.Element;
export declare const CommandScope: ({ children, commands, }: import("react").PropsWithChildren<{
    commands: readonly import("./card-interaction.types.js").AppCommand[];
}>) => import("react").JSX.Element;
export declare const ReaderRevealGroup: ({ children, revealFromStart, keepRowsVisible, }: import("../../../behaviors/accessibility/ReaderRevealGroup.js").ReaderRevealGroupProps) => import("react").JSX.Element;
export declare function CardInteraction({ children, value, onDrop, onDragChange, testID, }: CardInteractionProps): import("react").JSX.Element;
export declare function useUndoHistory(): {
    history: import("../../../behaviors/undo/undoHistory.js").UndoHistory;
    canUndo: boolean;
    canRedo: boolean;
};
export declare const usePullToRefresh: (reload?: () => Promise<void>, onRefreshError?: (error: unknown) => void) => import("react").JSX.Element | undefined;
//# sourceMappingURL=card-interaction.native.d.ts.map