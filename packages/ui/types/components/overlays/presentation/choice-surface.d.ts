import { type ReactElement, type ReactNode } from 'react';
/** Keep the transaction above the responsive presentation. Replacing the owner
 * invalidates every pending callback from the previous editing session. */
export declare function useChoiceDraft<T>(value: T, commit: (value: T) => void, options?: {
    disabled?: boolean;
    equals?: (a: T, b: T) => boolean;
    valid?: (value: T) => boolean;
    onFocus?: () => void;
    onBlur?: () => void;
}): {
    open: boolean;
    draft: T;
    updateDraft: (update: (draft: T) => T) => void;
    setDraft: (draft: T) => void;
    onOpenChange(next: boolean): void;
    onApply: () => void;
    applyDisabled: boolean | undefined;
};
export type ChoiceSurfaceProps = {
    label: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    trigger: ReactElement;
    children: ReactNode;
    inline?: boolean;
    /** The search editor owns opening, active descendant and browser focus. */
    editable?: boolean;
    onApply?: () => void;
    applyDisabled?: boolean;
    testID?: string;
    direction?: 'ltr' | 'rtl';
};
export declare function ChoiceSurface({ label, open, onOpenChange, trigger, children, inline, editable, onApply, applyDisabled, testID, direction, }: ChoiceSurfaceProps): import("react").JSX.Element;
//# sourceMappingURL=choice-surface.d.ts.map