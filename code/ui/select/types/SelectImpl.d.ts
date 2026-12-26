import { type ThestralUIElement } from '@thestralui/core';
import * as React from 'react';
import { useSelectItemParentContext } from './context.js';
import type { SelectImplProps } from './types.js';
export declare const SelectInlineImpl: (props: Pick<SelectImplProps, 'scope' | 'open' | 'listContentRef' | 'children'>) => React.JSX.Element;
export declare function useNativeSelectLabel(forwardedRef: React.Ref<ThestralUIElement> | undefined, controlled: boolean, context: ReturnType<typeof useSelectItemParentContext>, useSelectionName: boolean): {
    ref: React.Ref<ThestralUIElement>;
    'aria-label'?: string;
};
export declare function NativeSelectValue(): React.JSX.Element;
//# sourceMappingURL=SelectImpl.d.ts.map