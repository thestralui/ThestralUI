import * as React from 'react';
import type { FocusScopeProps } from './types.js';
import type { ScopedProps } from './types.js';
declare const createFocusScopeControllerScope: import("../../../hooks/create-context/index.js").CreateScope;
type FocusScopeControllerContextValue = Omit<FocusScopeProps, 'children' | 'asChild' | 'enabled' | 'loop' | 'trapped'> & {
    enabled?: FocusScopeProps['enabled'];
    loop?: FocusScopeProps['loop'];
    trapped?: FocusScopeProps['trapped'];
};
declare const FocusScopeControllerProvider: (props: Omit<FocusScopeProps, "asChild" | "children" | "enabled" | "loop" | "trapped"> & {
    enabled?: FocusScopeProps['enabled'];
    loop?: FocusScopeProps['loop'];
    trapped?: FocusScopeProps['trapped'];
} & {
    scope: import("../../../hooks/create-context/index.js").Scope<FocusScopeControllerContextValue>;
    children: React.ReactNode;
}) => import('react/jsx-runtime').JSX.Element, useFocusScopeControllerContext: (consumerName: string, scope: import("../../../hooks/create-context/index.js").Scope<FocusScopeControllerContextValue | undefined>, options?: {
    warn?: boolean;
    fallback?: Partial<FocusScopeControllerContextValue> | undefined;
} | undefined) => FocusScopeControllerContextValue;
export interface FocusScopeControllerProps extends ScopedProps<FocusScopeControllerContextValue> {
    children?: React.ReactNode;
}
declare function FocusScopeController(props: FocusScopeControllerProps): React.JSX.Element;
declare const FocusScopeControllerComponent: typeof FocusScopeController;
export { createFocusScopeControllerScope, FocusScopeControllerComponent as FocusScopeController, FocusScopeControllerProvider, useFocusScopeControllerContext, };
//# sourceMappingURL=FocusScopeController.d.ts.map