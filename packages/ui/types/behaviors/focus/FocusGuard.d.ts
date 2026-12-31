import * as React from 'react';
declare function FocusGuards(props: React.PropsWithChildren<Record<string, unknown>>): React.ReactNode;
/**
 * Injects a pair of focus guards at the edges of the whole DOM tree
 * to ensure `focusin` & `focusout` events can be caught consistently.
 */
declare function useFocusGuards(): void;
export { FocusGuards, FocusGuards as Root, useFocusGuards };
//# sourceMappingURL=FocusGuard.d.ts.map