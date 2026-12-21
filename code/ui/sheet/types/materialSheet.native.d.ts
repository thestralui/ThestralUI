import type { FormSheetProps } from 'react-native-screens/experimental';
import type { NativeSheetRenderer, NativeSheetRendererProps, SheetProps } from './types.js';
export declare function hasMaterialSheetPaneTitle(): boolean;
export declare function supportsMaterialSheet(props: SheetProps): boolean;
export declare function getMaterialSheet(): NativeSheetRenderer | undefined;
export declare function MaterialSheet({ Host, open, onOpenChange, snapPoints, position, onPositionChange, onDismiss, moveOnKeyboardChange, unmountChildrenWhenHidden, children, ref, 'aria-label': label, }: NativeSheetRendererProps & {
    Host: React.ComponentType<FormSheetProps>;
}): import("react").JSX.Element | null;
//# sourceMappingURL=materialSheet.native.d.ts.map