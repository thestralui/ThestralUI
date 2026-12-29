import * as React from 'react';
import type { FocusScopeProps } from './types.js';
type FocusScopeElement = React.ComponentRef<'div'>;
declare const FocusScope: import("@thestralui/compose-refs").RefComponent<HTMLDivElement, FocusScopeProps>;
export declare function useFocusScope(props: FocusScopeProps, forwardedRef?: React.Ref<FocusScopeElement>): {
    ref: (node: HTMLElement) => (() => void) | undefined;
    onKeyDown: (event: React.KeyboardEvent) => void;
};
export { FocusScope };
export type { FocusScopeProps };
//# sourceMappingURL=FocusScope.d.ts.map