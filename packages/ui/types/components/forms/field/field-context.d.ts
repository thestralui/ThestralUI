import * as React from 'react';
import type { FieldControlContextValue, FieldState, FieldStyleState } from './field.types.js';
export declare const defaultFieldState: FieldState;
export declare const defaultFieldControl: FieldControlContextValue;
export declare const FieldControlContext: React.Context<FieldControlContextValue>;
export declare const FieldControlProvider: React.Provider<FieldControlContextValue>;
export declare function useFieldControl(): FieldControlContextValue;
export declare const FieldStateContext: React.Context<FieldState>;
export declare function useFieldState(): FieldState;
export declare const FieldStyledContext: import("../../../styling/types/types.js").StyledContext<FieldStyleState, keyof FieldStyleState>;
//# sourceMappingURL=field-context.d.ts.map