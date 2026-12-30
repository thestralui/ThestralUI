import { type ComponentRef, type DetailedReactHTMLElement, type HTMLAttributes, type RefAttributes } from 'react';
type StructuralTag = 'code' | 'div' | 'optgroup' | 'option' | 'select' | 'span' | 'bdi' | 'button' | 'h2' | 'img' | 'input' | 'kbd' | 'li' | 'nav' | 'ol' | 'p' | 'style';
type HostRefs = {
    [K in StructuralTag]: ComponentRef<K>;
};
type HostProps<T> = HTMLAttributes<T> & RefAttributes<T> & {
    [key: `data-${string}`]: string | boolean | undefined;
};
type Templates = {
    [K in StructuralTag]: DetailedReactHTMLElement<HostProps<HostRefs[K]>, HostRefs[K]> & {
        type: K;
    };
};
export declare const htmlTemplates: Templates;
export {};
//# sourceMappingURL=htmlHosts.d.ts.map