import type { ComponentRef, ReactElement, ReactNode, ReactPortal, Ref } from 'react';
export declare let toolbarSlot: (register: Ref<ComponentRef<'div'>>) => ReactElement;
export declare let toolbarPortal: (render: (children: ReactNode, host: ComponentRef<'div'>) => ReactPortal, host: ComponentRef<'div'>, tools: ReactNode, gap: number) => ReactPortal;
export declare function bindToolbar(host: {
    toolbarSlot: typeof toolbarSlot;
    toolbarPortal: typeof toolbarPortal;
}): void;
//# sourceMappingURL=toolbar.d.ts.map