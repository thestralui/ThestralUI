import type { ComponentRef } from 'react';
type Control = NonNullable<ComponentRef<'label'>['parentElement']>;
export declare let observeLabel: (caption: ComponentRef<'label'>, controlRef: {
    current: Control | null;
}, htmlFor: string, id: string) => (() => void) | undefined;
export declare let disableLabel: (caption: Control) => () => void;
export declare function bindLabel(host: {
    observeLabel: typeof observeLabel;
    disableLabel: typeof disableLabel;
}): void;
export {};
//# sourceMappingURL=label.d.ts.map