export declare const borderTargets: Record<string, string[]>;
type Emit<State, Cursor> = (state: State, key: string, value: string, cursor: Cursor, original: unknown, contextOnly: boolean) => void;
export declare function expandBorder<State, Cursor>(property: string, raw: string, native: boolean, state: State, cursor: Cursor, originalValue: unknown, contextOnly: boolean, emitProperty: Emit<State, Cursor>, emitResolved: Emit<State, Cursor>): void;
export declare function expandTextDecoration<State, Cursor>(raw: string, native: boolean, state: State, cursor: Cursor, originalValue: unknown, contextOnly: boolean, emitResolved: Emit<State, Cursor>): void;
export {};
//# sourceMappingURL=decorationRules.d.ts.map