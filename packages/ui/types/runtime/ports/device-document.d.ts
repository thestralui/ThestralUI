import type { ComponentProps, ComponentType, ReactElement } from 'react';
import type { DocumentHost } from '@thestralui/contracts/rendering/document';
export declare let renderDocument: (Host: ComponentType<Record<string, unknown>>, props: ComponentProps<DocumentHost>, height: number) => ReactElement;
export declare function bindDeviceDocument(host: {
    renderDocument: typeof renderDocument;
}): void;
//# sourceMappingURL=device-document.d.ts.map