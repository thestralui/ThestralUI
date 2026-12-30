import React from 'react';
import { type ThestralUIElement } from '../../../styling/types/types.js';
import type { SheetProps } from './sheet.types.js';
import type { SheetOpenState } from './use-sheet-open-state.js';
export declare function useSheetState(props: SheetProps, state: SheetOpenState): {
    modal: boolean;
    open: boolean;
    setOpen: import("../../../hooks/use-controllable-state/index.js").ControllableStateSetter<boolean, import("../../../styling/eventDetails.js").ThestralUIChangeEventDetails>;
    hidden: boolean;
    contentRef: React.RefObject<ThestralUIElement | null>;
    handleRef: React.RefObject<ThestralUIElement | null>;
    frameSize: number;
    setFrameSize: React.Dispatch<React.SetStateAction<number>>;
    maxContentSize: number;
    dismissOnOverlayPress: boolean;
    dismissOnSnapToBottom: boolean;
    scope: string;
    hasFit: boolean;
    position: number;
    snapPoints: (string | number)[];
    snapPointsMode: import("./sheet.types.js").SnapPointsMode;
    setMaxContentSize: React.Dispatch<React.SetStateAction<number>>;
    setPosition: (next: number) => void;
    setPositionImmediate: import("../../../hooks/use-controllable-state/index.js").ControllableStateSetter<number, import("../../../styling/eventDetails.js").ThestralUIChangeEventDetails>;
};
//# sourceMappingURL=use-sheet-state.d.ts.map