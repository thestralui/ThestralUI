import type { Edit, Value } from '../../control.types';
import type { Suggestion } from './combobox.model';
export type { Suggestion } from './combobox.model';
export type Selection = ({
    multiple?: false;
} & Value<string>) | ({
    multiple: true;
} & Value<string[]>);
export type Open = {
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
};
export type Status = {
    loading?: boolean;
    error?: string;
    emptyText?: string;
};
export type ComboboxProps = Edit & Selection & Open & Status & {
    options: readonly Suggestion[];
    presentation?: 'auto' | 'inline';
    autoFocus?: boolean;
    placeholder?: string;
    query?: string;
    defaultQuery?: string;
    onQueryChange?: (query: string) => void;
    /** Manual mode preserves the supplied result order and skips filtering. */
    filter?: 'local' | 'manual';
    selectedLabel?: (value: string) => string;
    onEndReached?: () => void;
    onActiveChange?: (value: string | null) => void;
};
