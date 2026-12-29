/** WebKit does not expose a same-origin iframe's HTTP status in navigation timing. */
export declare function documentFrameSource(url: string, response: Response): Promise<{
    src: string;
} | {
    srcDoc: string;
}>;
export declare function needsDocumentRequest(container: Pick<HTMLDivElement, 'ownerDocument'>, url: string): boolean;
export declare function hasDocumentError(doc: HTMLIFrameElement['contentDocument']): boolean;
export declare function followDocumentLinks(element: HTMLIFrameElement, doc: NonNullable<HTMLIFrameElement['contentDocument']>, visit: (href: string) => void): () => void;
//# sourceMappingURL=webViewResponse.d.ts.map