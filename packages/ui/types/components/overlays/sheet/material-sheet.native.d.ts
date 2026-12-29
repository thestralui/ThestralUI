import { type FormSheetHost } from '../../../runtime/ports/form-sheet.native.js';
import type { NativeSheetRenderer, NativeSheetRendererProps } from './sheet.types.js';
export declare function getMaterialSheet(required?: boolean): NativeSheetRenderer | undefined;
export declare function MaterialSheet({ Host, open, onOpenChange, snapPoints, position, onPositionChange, onDismiss, moveOnKeyboardChange, modal, disableRemoveScroll, disableDrag, dismissOnOverlayPress, dismissOnSnapToBottom, showsGrabber, unmountChildrenWhenHidden, children, ref, 'aria-label': label, }: NativeSheetRendererProps & {
    Host: FormSheetHost;
}): import("react").JSX.Element | null;
//# sourceMappingURL=material-sheet.native.d.ts.map