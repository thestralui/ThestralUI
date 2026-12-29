import type { ScrollBridge, SheetProps } from './sheet.types.js';
import type { SheetOpenState } from './use-sheet-open-state.js';
import { useSheetState } from './use-sheet-state.js';
export type SheetContextValue = (ReturnType<typeof useSheetProviderProps> & {
    keyboardOccludedHeight: number;
    isKeyboardVisible: boolean;
    keyboardStableFrameHeight: number;
    setHasScrollView: (val: boolean) => void;
}) | (Omit<ReturnType<typeof useSheetState>, 'maxContentSize'> & {
    onlyShowContainer: true;
    scrollBridge?: undefined;
});
export declare function useSheetProviderProps(props: SheetProps, state: SheetOpenState, adaptedScrollLock?: boolean): {
    modal: boolean;
    open: boolean;
    setOpen: import("../../../hooks/use-controllable-state/index.js").ControllableStateSetter<boolean, import("../../../styling/eventDetails.js").ThestralUIChangeEventDetails>;
    hidden: boolean;
    contentRef: import("react").RefObject<import("../../../styling/types/types.js").ThestralUIElement | null>;
    handleRef: import("react").RefObject<import("../../../styling/types/types.js").ThestralUIElement | null>;
    frameSize: number;
    setFrameSize: import("react").Dispatch<import("react").SetStateAction<number>>;
    dismissOnOverlayPress: boolean;
    dismissOnSnapToBottom: boolean;
    scope: string;
    hasFit: boolean;
    position: number;
    snapPoints: (string | number)[];
    snapPointsMode: import("./sheet.types.js").SnapPointsMode;
    setMaxContentSize: import("react").Dispatch<import("react").SetStateAction<number>>;
    setPosition: (next: number) => void;
    setPositionImmediate: import("../../../hooks/use-controllable-state/index.js").ControllableStateSetter<number, import("../../../styling/eventDetails.js").ThestralUIChangeEventDetails>;
    screenSize: number;
    maxSnapPoint: string | number;
    disableRemoveScroll: boolean;
    scrollBridge: ScrollBridge;
    onlyShowContainer: false;
};
//# sourceMappingURL=use-sheet-provider-props.d.ts.map