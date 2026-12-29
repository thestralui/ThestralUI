import type { ComponentRef } from 'react';
export declare let asCheckboxInput: (host: unknown) => ComponentRef<'input'> | null;
export declare let observeCheckboxKeys: (button: ComponentRef<'button'> | null) => (() => void) | undefined;
export declare function bindCheckboxKeys(host: {
    asCheckboxInput: typeof asCheckboxInput;
    observeCheckboxKeys: typeof observeCheckboxKeys;
}): void;
//# sourceMappingURL=checkbox-keys.d.ts.map