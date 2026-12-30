import * as React from 'react';
import type { FocusScopeProps } from './types.js';
type FocusScopeElement = React.ComponentRef<'div'>;
declare const FocusScope: import("../../../runtime/refs/index.js").RefComponent<HTMLDivElement, FocusScopeProps>;
export declare function useFocusScope(props: FocusScopeProps, forwardedRef?: React.Ref<FocusScopeElement>): {
    ref: (node: HTMLSpanElement) => (() => void) | undefined;
    onKeyDown: (event: React.KeyboardEvent) => void;
};
export { FocusScope };
export type { FocusScopeProps };
//# sourceMappingURL=FocusScope.d.ts.map