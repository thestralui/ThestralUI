type Control = NonNullable<HTMLLabelElement['parentElement']>;
export declare function observeLabel(caption: HTMLLabelElement, controlRef: {
    current: Control | null;
}, htmlFor: string, id: string): (() => void) | undefined;
export declare function disableLabel(caption: Control): () => void;
export {};
//# sourceMappingURL=labelHost.d.ts.map