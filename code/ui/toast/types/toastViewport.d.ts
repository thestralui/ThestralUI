type Viewport = NonNullable<ParentNode['parentElement']>;
export declare function observeToastHeight(view: NonNullable<Viewport['ownerDocument']['defaultView']>, setViewportHeight: (height: number) => void): () => void;
export declare function observeToastShortcut(viewport: Viewport, hotkey: readonly string[], expand: () => void): () => void;
export {};
//# sourceMappingURL=toastViewport.d.ts.map