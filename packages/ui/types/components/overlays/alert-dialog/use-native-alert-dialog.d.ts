import type { DialogProps } from '../dialog/index.js';
import type * as React from 'react';
/**
 * `native` asks for the platform's own alert, which the web does not have, so
 * the web build always falls through to the real dialog. The native sibling is
 * where the work happens.
 */
export declare const useNativeAlertDialog: (_props: DialogProps & {
    native?: boolean;
}, _portal: React.ElementType) => React.ReactElement | null;
//# sourceMappingURL=use-native-alert-dialog.d.ts.map