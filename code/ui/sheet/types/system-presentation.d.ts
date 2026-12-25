import type { ReactNode, Ref } from 'react';
import type { ViewInstance } from '@thestralui/react-native-types';
import type { NativeSheetSnapPoint } from './types.js';
export type SystemPresentationProps = {
    kind: 'sheet' | 'popover' | 'dialog';
    appearance?: 'dark' | 'light' | null;
    showsGrabber?: boolean;
    dismissOnOverlayPress?: boolean;
    label?: string;
    onAppear?: () => void;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    position?: number;
    onPositionChange?: (position: number) => void;
    snapPoints?: readonly NativeSheetSnapPoint[];
    onDismiss?: () => void;
    dismissible?: boolean;
    disableDrag?: boolean;
    anchorID?: string;
    anchorRef?: {
        current: unknown;
    };
    anchorRect?: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    fitHeight?: number;
    children: ReactNode;
    ref?: Ref<ViewInstance>;
};
export declare function hasSystemPresentation(_control?: 'Sheet' | 'Popover'): boolean;
export declare function SystemPresentation(_props: SystemPresentationProps): null;
//# sourceMappingURL=system-presentation.d.ts.map