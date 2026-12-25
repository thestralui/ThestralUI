import type { ThestralUIChangeEventDetails } from '@thestralui/core';
import type { SheetProps } from './types.js';
import type { SheetControllerContextValue } from './useSheetController.js';
export declare const useSheetOpenState: (props: SheetProps, strategy?: 'prop-wins' | 'most-recent-wins') => {
    open: boolean;
    setOpen: import("@thestralui/use-controllable-state").ControllableStateSetter<boolean, ThestralUIChangeEventDetails>;
    isHidden: boolean | undefined;
    controller: SheetControllerContextValue | null;
    strategy: "most-recent-wins" | "prop-wins";
    onNativeDismiss: (() => void | undefined) | undefined;
};
export type SheetOpenState = ReturnType<typeof useSheetOpenState>;
//# sourceMappingURL=useSheetOpenState.d.ts.map