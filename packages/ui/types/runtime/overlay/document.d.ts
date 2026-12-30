import type { ComponentRef, FunctionComponent, Ref } from 'react';
type Marker = ComponentRef<'template'>;
type CurrentDocument = () => object | undefined;
export declare let DocumentMarker: FunctionComponent<{
    ref: Ref<Marker>;
}> & {
    owner: CurrentDocument;
};
export declare function bindRuntimeOverlayDocument(host: {
    DocumentMarker: typeof DocumentMarker;
}): void;
export {};
//# sourceMappingURL=document.d.ts.map