import { type ComponentType, type ReactNode } from 'react';
import type { SelectContextValue, SelectItemParentContextValue } from './select.types.js';
export declare const SelectZIndexContext: import("react").Context<number | undefined>;
export declare const SelectNativeComponentContext: import("react").Context<ComponentType<any> | null>;
export declare const SelectProvider: import("react").Provider<SelectContextValue> & import("react").ProviderExoticComponent<Partial<SelectContextValue> & {
    children?: ReactNode;
    scope?: string;
}>, useSelectContext: (scope?: string) => SelectContextValue;
export declare const SelectItemParentProvider: import("react").Provider<SelectItemParentContextValue> & import("react").ProviderExoticComponent<Partial<SelectItemParentContextValue> & {
    children?: ReactNode;
    scope?: string;
}>, useSelectItemParentContext: (scope?: string) => SelectItemParentContextValue;
export declare const ForwardSelectContext: ({ context, itemContext, children, }: {
    children?: ReactNode;
    context: SelectContextValue;
    itemContext: SelectItemParentContextValue;
}) => ReactNode;
//# sourceMappingURL=select.context.d.ts.map