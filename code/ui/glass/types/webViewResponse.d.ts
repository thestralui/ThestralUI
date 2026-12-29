type DocumentWindow = NonNullable<React.ComponentRef<'span'>['ownerDocument']['defaultView']>;
export declare const getDocumentWindow: () => DocumentWindow | undefined;
export declare function needsDocumentRequest(container: Pick<HTMLDivElement, 'ownerDocument'>, url: string): boolean;
export declare function hasDocumentError(doc: HTMLIFrameElement['contentDocument']): boolean;
export declare function followDocumentLinks(element: HTMLIFrameElement, doc: NonNullable<HTMLIFrameElement['contentDocument']>, visit: (href: string) => void): () => void;
export {};
//# sourceMappingURL=webViewResponse.d.ts.map