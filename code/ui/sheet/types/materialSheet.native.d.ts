import { type FormSheetHost } from './formSheet.native.js';
import type { NativeSheetRenderer, NativeSheetRendererProps } from './types.js';
export declare function getMaterialSheet(required?: boolean): NativeSheetRenderer | undefined;
export declare function MaterialSheet({ Host, open, onOpenChange, snapPoints, position, onPositionChange, onDismiss, moveOnKeyboardChange, modal, disableRemoveScroll, disableDrag, dismissOnOverlayPress, dismissOnSnapToBottom, showsGrabber, unmountChildrenWhenHidden, children, ref, 'aria-label': label, }: NativeSheetRendererProps & {
    Host: FormSheetHost;
}): import("react").JSX.Element | null;
//# sourceMappingURL=materialSheet.native.d.ts.map