import type * as React from 'react';
export declare let syncTabStop: (host: unknown) => void;
export declare let focusTab: (event: React.KeyboardEvent, dir: string | undefined, action: (vertical: boolean) => 'Home' | 'End' | -1 | 0 | 1) => void;
export declare function bindTabFocus(host: {
    syncTabStop: typeof syncTabStop;
    focusTab: typeof focusTab;
}): void;
//# sourceMappingURL=tab-focus.d.ts.map