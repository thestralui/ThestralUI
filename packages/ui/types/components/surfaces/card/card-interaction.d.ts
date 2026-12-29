import type { CardInteractionProps } from './card-interaction.types.js';
import type { ReaderRevealGroupProps } from '../../../behaviors/accessibility/ReaderRevealGroup.js';
import type { SwipeActionProps } from '../../../behaviors/gestures/behaviourTypes.js';
export declare function ReaderRevealGroup({ children }: ReaderRevealGroupProps): import("react").JSX.Element;
export declare function SwipeActionRow({ fallback, onOpen }: SwipeActionProps): import("react").JSX.Element;
export declare function CardInteraction({ children, value, testID, onDragChange, onDrop, }: CardInteractionProps): import("react").JSX.Element;
export declare function useUndoHistory(): {
    history: import("../../../behaviors/undo/undoHistory.js").UndoHistory;
    canUndo: boolean;
    canRedo: boolean;
};
export { usePullToRefresh } from '../../layout/scroll-view/use-pull-to-refresh.js';
//# sourceMappingURL=card-interaction.d.ts.map