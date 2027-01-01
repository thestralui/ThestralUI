import type { Edit, Value } from '../../control.types.js';
export type CodeInputProps = Edit & Value<string> & {
    /** Number of characters, from 1 through 12. Defaults to six. */
    length?: number;
    /** Alphanumeric codes allow ASCII letters and normalize them to uppercase. */
    alphabet?: 'digits' | 'alphanumeric';
    /** Use secure entry and show only the number of filled cells. */
    masked?: boolean;
    autoFocus?: boolean;
    /** Called only when an edit is accepted and fills the last open position. */
    onComplete?: (value: string) => void;
};
//# sourceMappingURL=code-input.types.d.ts.map