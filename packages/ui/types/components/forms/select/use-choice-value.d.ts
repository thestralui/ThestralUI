import type { Value } from '../../control.types.js';
/** Keep the owner's key across a reload, but submit only the currently legal
 * value. Changing the available options or bounds is never a user edit. */
export declare function useChoiceValue<T>(props: Value<T>, fallback: T, resolve: (value: T) => T): {
    value: T;
    onValueChange(next: T): void;
};
//# sourceMappingURL=use-choice-value.d.ts.map