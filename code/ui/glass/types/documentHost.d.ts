export declare function isWebAddress(value: string): boolean;
export declare function resolveDocumentLink(href: string, base: string): URL;
export declare function documentRequest(): AbortController;
export declare function isDocumentHost(node: unknown): node is React.ComponentRef<'span'>;
/** WebKit does not expose a same-origin iframe's HTTP status in navigation timing. */
export declare function documentFrameSource(url: string, response: Response): Promise<{
    src: string;
} | {
    srcDoc: string;
}>;
//# sourceMappingURL=documentHost.d.ts.map