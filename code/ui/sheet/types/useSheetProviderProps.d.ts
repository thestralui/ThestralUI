import type { ScrollBridge, SheetProps } from './types.js';
import type { SheetOpenState } from './useSheetOpenState.js';
import { useSheetState } from './useSheetState.js';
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
    setOpen: import("@thestralui/use-controllable-state").ControllableStateSetter<boolean, import("@thestralui/core").ThestralUIChangeEventDetails>;
    hidden: boolean;
    contentRef: import("react").RefObject<import("@thestralui/core").ThestralUIElement | null>;
    handleRef: import("react").RefObject<import("@thestralui/core").ThestralUIElement | null>;
    frameSize: number;
    setFrameSize: import("react").Dispatch<import("react").SetStateAction<number>>;
    dismissOnOverlayPress: boolean;
    dismissOnSnapToBottom: boolean;
    scope: string;
    hasFit: boolean;
    position: number;
    snapPoints: (string | number)[];
    snapPointsMode: import("./types.js").SnapPointsMode;
    setMaxContentSize: import("react").Dispatch<import("react").SetStateAction<number>>;
    setPosition: (next: number) => void;
    setPositionImmediate: import("@thestralui/use-controllable-state").ControllableStateSetter<number, import("@thestralui/core").ThestralUIChangeEventDetails>;
    screenSize: number;
    maxSnapPoint: string | number;
    disableRemoveScroll: boolean;
    scrollBridge: ScrollBridge;
    onlyShowContainer: false;
};
//# sourceMappingURL=useSheetProviderProps.d.ts.map