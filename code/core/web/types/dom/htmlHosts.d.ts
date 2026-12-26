import { type HTMLAttributes, type RefAttributes } from 'react';
type HostProps<T extends HTMLElement> = HTMLAttributes<T> & RefAttributes<T> & {
    [key: `data-${string}`]: string | boolean | undefined;
};
export declare const htmlTemplates: {
    readonly code: import("react").DetailedReactHTMLElement<HostProps<HTMLElement>, HTMLElement>;
    readonly div: import("react").DetailedReactHTMLElement<HostProps<HTMLDivElement>, HTMLDivElement>;
    readonly select: import("react").DetailedReactHTMLElement<HostProps<HTMLSelectElement>, HTMLSelectElement>;
    readonly span: import("react").DetailedReactHTMLElement<HostProps<HTMLSpanElement>, HTMLSpanElement>;
};
export {};
//# sourceMappingURL=htmlHosts.d.ts.map