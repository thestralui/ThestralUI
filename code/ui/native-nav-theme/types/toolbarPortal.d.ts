import { type ReactNode, type ReactPortal, type Ref } from 'react';
export declare function toolbarSlot(register: Ref<HTMLDivElement>): import("react").DetailedReactHTMLElement<{
    ref: Ref<HTMLDivElement>;
    style: {
        display: "contents";
    };
}, HTMLDivElement>;
export declare function toolbarPortal(render: (children: ReactNode, host: HTMLDivElement) => ReactPortal, host: HTMLDivElement, tools: ReactNode, gap: number): ReactPortal;
//# sourceMappingURL=toolbarPortal.d.ts.map