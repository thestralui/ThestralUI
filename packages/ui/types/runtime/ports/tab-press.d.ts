import type { KeyboardEvent } from 'react';
export declare let tabPressBlocked: (web: boolean, event: unknown) => boolean | undefined;
export declare let activateTab: (event: KeyboardEvent, requestSelection: () => void) => void;
export declare function bindTabPress(host: {
    tabPressBlocked: typeof tabPressBlocked;
    activateTab: typeof activateTab;
}): void;
//# sourceMappingURL=tab-press.d.ts.map