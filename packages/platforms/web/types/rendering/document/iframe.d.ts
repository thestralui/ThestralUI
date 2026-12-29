export declare const frameAttributes: {
    readonly className: 't-document-view';
    readonly sandbox: 'allow-same-origin';
    readonly referrerPolicy: 'no-referrer';
};
export declare const frameStyle = ".t-document-view{display:block;width:100%;height:100%;min-height:0;border:0}.t-document-view:is(:focus-visible,[data-document-focus]){outline:2px solid var(--outline-color,Highlight);outline-offset:-2px}";
export declare function observeFrameFocus(frame: HTMLIFrameElement): () => void;
export declare function scrollToAnchor(doc: NonNullable<HTMLIFrameElement['contentDocument']>, url: string): void;
//# sourceMappingURL=iframe.d.ts.map