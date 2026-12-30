import { type ThestralUIElement } from '../../../styling/types/types.js';
import * as React from 'react';
import { useSelectItemParentContext } from './select.context.js';
import type { SelectImplProps } from './select.types.js';
export declare const SelectInlineImpl: (props: Pick<SelectImplProps, 'scope' | 'open' | 'listContentRef' | 'children'>) => React.JSX.Element;
export declare function useNativeSelectLabel(forwardedRef: React.Ref<ThestralUIElement> | undefined, controlled: boolean, context: ReturnType<typeof useSelectItemParentContext>, useSelectionName: boolean): {
    ref: React.Ref<ThestralUIElement>;
    'aria-label'?: string;
};
export declare function NativeSelectValue(): React.JSX.Element;
//# sourceMappingURL=select-impl.d.ts.map