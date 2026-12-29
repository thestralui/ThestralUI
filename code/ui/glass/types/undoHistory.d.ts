type Direction = 'undo' | 'redo';
export interface NativeHistory {
    register: (id: number, title: string) => void | Promise<boolean>;
    perform: (direction: Direction, id: number) => void | Promise<boolean>;
    subscribe: (fn: (id: number, direction: Direction) => void) => () => void;
    clear: () => void;
}
export declare class UndoHistory {
    private native?;
    private nextID;
    private past;
    private future;
    private listeners;
    constructor(native?: NativeHistory | undefined);
    subscribe: (fn: () => void) => () => void;
    get availability(): number;
    record(title: string, undo: () => void, redo: () => void): void;
    replay: (id: number, direction: Direction) => void;
    perform: (direction: Direction) => void;
}
export declare function useHistory(makeNative?: () => NativeHistory | undefined): {
    history: UndoHistory;
    canUndo: boolean;
    canRedo: boolean;
};
export {};
//# sourceMappingURL=undoHistory.d.ts.map