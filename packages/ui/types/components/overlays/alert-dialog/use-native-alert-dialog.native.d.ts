import type { DialogProps } from '../dialog/index.js';
import * as React from 'react';
/**
 * Pass statically readable titles and buttons to the platform presenter. Opaque content
 * falls through to a native dialog so React can render the translation.
 */
export declare const useNativeAlertDialog: (props: DialogProps & {
    native?: boolean;
    onOpenChange: (open: boolean) => void;
}, portal: React.ElementType) => React.ReactElement | null;
//# sourceMappingURL=use-native-alert-dialog.native.d.ts.map