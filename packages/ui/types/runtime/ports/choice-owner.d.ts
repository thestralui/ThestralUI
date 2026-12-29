import type { ComponentRef } from 'react';
export declare let hasForm: (host: unknown) => boolean;
export declare let restoreChecked: (input: ComponentRef<'input'>, checked: boolean) => void;
export declare function bindChoiceOwner(host: {
    hasForm: typeof hasForm;
    restoreChecked: typeof restoreChecked;
}): void;
//# sourceMappingURL=choice-owner.d.ts.map