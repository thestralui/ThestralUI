export declare function isWebAddress(value: string): boolean;
export declare function resolveDocumentLink(href: string, base: string): URL;
export declare function documentRequest(): AbortController;
export declare function isDocumentHost(node: unknown): node is React.ComponentRef<'span'>;
type FrameSource = {
    srcDoc: string;
} | {
    src: string;
    release?: () => void;
};
/** WebKit does not expose a same-origin iframe's HTTP status in navigation timing. */
export declare function documentFrameSource(url: string, response: Response, signal: AbortSignal): Promise<FrameSource>;
export declare function documentHTMLSource(html: string, signal: AbortSignal, address?: string): FrameSource | Promise<FrameSource>;
export {};
//# sourceMappingURL=links.d.ts.map