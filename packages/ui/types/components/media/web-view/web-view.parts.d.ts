import { type WebViewProps } from './web-view-types.js';
type Page = NonNullable<React.ComponentRef<'span'>['ownerDocument']['defaultView']>;
type FrameLocation = {
    src: string;
} | {
    srcDoc: string;
};
type FrameSource = FrameLocation & {
    release?: () => void;
};
type DocumentHost = {
    isWebAddress: (value: string) => boolean;
    resolveDocumentLink: (href: string, base: string) => InstanceType<Page['URL']>;
    documentRequest: () => InstanceType<Page['AbortController']>;
    isDocumentHost: (node: unknown) => node is React.ComponentRef<'span'>;
    documentFrameSource: (url: string, response: Awaited<ReturnType<Page['fetch']>>, signal: AbortSignal) => Promise<FrameSource>;
    documentHTMLSource: (html: string, signal: AbortSignal) => FrameSource | Promise<FrameSource>;
    needsDocumentRequest: (container: Pick<React.ComponentRef<'div'>, 'ownerDocument'>, url: string) => boolean;
    hasDocumentError: (doc: React.ComponentRef<'iframe'>['contentDocument']) => boolean;
    followDocumentLinks: (element: React.ComponentRef<'iframe'>, doc: NonNullable<React.ComponentRef<'iframe'>['contentDocument']>, visit: (href: string) => void) => () => void;
    frameAttributes: {
        readonly className: 't-document-view';
        readonly sandbox: 'allow-same-origin';
        readonly referrerPolicy: 'no-referrer';
    };
    frameStyle: string;
    observeFrameFocus: (frame: React.ComponentRef<'iframe'>) => () => void;
    scrollToAnchor: (doc: NonNullable<React.ComponentRef<'iframe'>['contentDocument']>, url: string) => void;
};
export declare function createWebView(host: DocumentHost): (props: WebViewProps) => import("react").JSX.Element;
export {};
//# sourceMappingURL=web-view.parts.d.ts.map