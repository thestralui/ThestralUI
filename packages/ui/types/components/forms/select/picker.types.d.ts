import type { Edit, Value } from '../../control.types.js';
import type { PickerOption } from './picker.model.js';
export type { PickerOption } from './picker.model.js';
export type PickerProps = Edit & Value<string> & {
    /** Unique nonempty values. The first enabled option is the initial default. */
    options: readonly PickerOption[];
    presentation?: 'menu' | 'wheel' | 'inline';
    fullWidth?: boolean;
    androidInlineColumns?: 1 | 2;
    inlineIndicator?: 'checkmark' | 'radio';
    loading?: boolean;
    error?: string;
    emptyText?: string;
};
//# sourceMappingURL=picker.types.d.ts.map