export declare function lacksNavigationStatus(owner: Document): boolean;
/** WebKit suppresses click and hashchange listeners inside script-disabled documents.
 * A local fragment preserves native link activation. Its host observes only while links exist. */
export declare function observeDocumentLinks(doc: Document, visit: (href: string) => void): () => void;
/** WebKit does not expose a same-origin iframe's HTTP status in navigation timing. */
export declare function documentFrameSource(url: string, response: Response): Promise<{
    src: string;
} | {
    srcDoc: string;
}>;
//# sourceMappingURL=webViewResponse.d.ts.map