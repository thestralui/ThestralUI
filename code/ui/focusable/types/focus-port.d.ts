export interface Focusable {
    focus(): void;
    focusAndSelect?(): void;
    activate?(): void;
    disabled?: boolean;
}
export interface Focus<Host = unknown> {
    registerFocusable(id: string, input: Focusable): () => void;
    unregisterFocusable(id: string): void;
    focusFocusable(id: string, select?: boolean): void;
    requestReaderFocus(node: Host): void;
    activeElement(): Host | null;
    focus(node: Host): void;
    trapFocus(container: Host, options: {
        loop: boolean;
        noFocus: boolean;
    }): () => void;
    returnFocus(node: Host): void;
}
//# sourceMappingURL=focus-port.d.ts.map