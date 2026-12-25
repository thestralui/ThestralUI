import { type ThestralUIElement, type ViewProps } from '@thestralui/core';
import * as React from 'react';
import type { SelectImplProps } from './types.js';
export declare const SelectInlineImpl: (props: Pick<SelectImplProps, 'scope' | 'open' | 'listContentRef' | 'children'>) => React.JSX.Element;
export declare function useNativeSelectLabel(forwardedRef: React.Ref<ThestralUIElement> | undefined, props: ViewProps): {
    ref: React.Ref<ThestralUIElement>;
    'aria-label'?: string;
};
export declare function NativeSelectValue(): React.JSX.Element;
//# sourceMappingURL=SelectImpl.d.ts.map