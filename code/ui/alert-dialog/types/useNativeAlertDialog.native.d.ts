import type { DialogProps } from '@thestralui/dialog';
import * as React from 'react';
/**
 * Pass statically readable titles and buttons to the platform presenter. Opaque content
 * falls through to a native dialog so React can render the translation.
 */
export declare const useNativeAlertDialog: (props: DialogProps & {
    native?: boolean;
    onOpenChange: (open: boolean) => void;
}, portal: React.ElementType) => React.ReactElement | null;
//# sourceMappingURL=useNativeAlertDialog.native.d.ts.map