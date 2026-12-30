export interface CardMoveOptions {
    /** Application-local identifier carried by a drag. */
    value?: string;
    onDrop?: (value: string) => void;
    onDragChange?: (dragging: boolean) => void;
}
export declare function createUseCardMove<Control extends {
    focus(): void;
}, Owner extends object>(getHost: () => {
    ownerOf(control: Control): Owner;
    observe(owner: Owner, sync: () => void): () => void;
    announce(owner: Owner): void;
    listenForCancel(owner: Owner, cancel: () => void): () => void;
}): (control: Control | null, { value, onDrop, onDragChange }: CardMoveOptions) => {
    readonly source: boolean;
    readonly action: "card.cancelMove" | "card.dropHere" | "card.move";
    readonly available: boolean;
    readonly activate: () => void;
};
//# sourceMappingURL=useCardMove.d.ts.map