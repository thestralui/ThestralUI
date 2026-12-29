import type { ThestralUIChangeEventDetails } from '../../../styling/eventDetails.js';
import type { SheetProps } from './sheet.types.js';
import type { SheetControllerContextValue } from './use-sheet-controller.js';
export declare const useSheetOpenState: (props: SheetProps, strategy?: 'prop-wins' | 'most-recent-wins') => {
    open: boolean;
    setOpen: import("../../../hooks/use-controllable-state/index.js").ControllableStateSetter<boolean, ThestralUIChangeEventDetails>;
    isHidden: boolean | undefined;
    controller: SheetControllerContextValue | null;
    strategy: "most-recent-wins" | "prop-wins";
    onNativeDismiss: (() => void | undefined) | undefined;
};
export type SheetOpenState = ReturnType<typeof useSheetOpenState>;
//# sourceMappingURL=use-sheet-open-state.d.ts.map