import React from 'react';
import { type ThestralUIElement } from '@thestralui/core';
import type { SheetProps } from './types.js';
import type { SheetOpenState } from './useSheetOpenState.js';
export declare function useSheetState(props: SheetProps, state: SheetOpenState): {
    modal: boolean;
    open: boolean;
    setOpen: import("@thestralui/use-controllable-state").ControllableStateSetter<boolean, import("@thestralui/core").ThestralUIChangeEventDetails>;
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
    snapPointsMode: import("./types.js").SnapPointsMode;
    setMaxContentSize: React.Dispatch<React.SetStateAction<number>>;
    setPosition: (next: number) => void;
    setPositionImmediate: import("@thestralui/use-controllable-state").ControllableStateSetter<number, import("@thestralui/core").ThestralUIChangeEventDetails>;
};
//# sourceMappingURL=useSheetState.d.ts.map