import type { ComponentRef, JSX, Ref } from 'react';
type Marker = (props: {
    ref: Ref<HTMLTemplateElement>;
}) => JSX.Element;
type Owner = ComponentRef<'template'> extends {
    ownerDocument: infer Doc;
} ? Doc : never;
export declare const DocumentMarker: Marker & {
    owner(): Owner | undefined;
};
export {};
//# sourceMappingURL=document-marker.d.ts.map