import type { ComponentRef } from 'react';
export declare let activateRadio: (button: ComponentRef<'button'> | null) => void;
export declare let observeRadioKeys: (button: ComponentRef<'button'>, isArrowKeyPressedRef: {
    current: boolean;
}) => (() => void) | undefined;
export declare function bindRadio(host: {
    activateRadio: typeof activateRadio;
    observeRadioKeys: typeof observeRadioKeys;
}): void;
//# sourceMappingURL=radio.d.ts.map