import { type PropsWithChildren } from 'react';
import { type AppCommand } from './CommandScope.js';
import type { CardInteractionProps } from './behaviourTypes.js';
import type { ReaderRevealGroupProps } from './ReaderRevealGroup.js';
import type { SwipeActionProps } from './gestureTypes.js';
export declare function ReaderRevealGroup({ children }: ReaderRevealGroupProps): import("react").JSX.Element;
export declare function SwipeActionRow({ fallback, onOpen }: SwipeActionProps): import("react").JSX.Element;
export declare function CardInteraction({ children, value, testID, onDragChange, onDrop, }: CardInteractionProps): import("react").JSX.Element;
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