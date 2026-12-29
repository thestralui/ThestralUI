import type React from 'react';
import { type StyledContext } from '../../../styling/types/types.js';
import type { SheetTransitionEvent } from './sheet.types.js';
export declare const useSheetController: (scope?: string) => {
    controller: SheetControllerContextValue | null;
    isHidden: boolean | undefined;
    isShowingNonSheet: boolean | undefined;
    disableDrag: boolean | undefined;
};
export declare const SheetControllerContext: StyledContext<SheetControllerContextValue> & React.Context<SheetControllerContextValue | null>;
export type SheetControllerContextValue = {
    id?: string;
    disableDrag?: boolean;
    open?: boolean;
    hidden?: boolean;
    onOpenChange?: React.Dispatch<React.SetStateAction<boolean>> | ((val: boolean) => void);
    onTransition?: (e: SheetTransitionEvent) => void;
    skipNextAnimation?: boolean;
};
//# sourceMappingURL=use-sheet-controller.d.ts.map