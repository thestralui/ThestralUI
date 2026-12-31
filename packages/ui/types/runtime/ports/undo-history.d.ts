import type { BridgeOwner } from '@thestralui/contracts/system-ui/controls';
type Direction = 'undo' | 'redo';
type Replay = {
    owner: number;
    id: number;
    redo: boolean;
};
interface UndoBridge {
    registerUndo?(owner: number, id: number, title: string): Promise<boolean>;
    performUndo(owner: number, redo: boolean, id: number): Promise<boolean>;
    clearUndo(owner: number): void;
    addListener(name: 'onUndoReplay', fn: (event: Replay) => void): {
        remove(): void;
    };
}
export declare let nativeHistory: (bridge: UndoBridge | undefined, host: BridgeOwner) => {
    register: (id: number, title: string) => Promise<boolean>;
    perform: (direction: Direction, id: number) => Promise<boolean>;
    clear: () => void;
    subscribe(fn: (id: number, direction: Direction) => void): () => void;
} | undefined;
export declare function bindUndoHistory(host: {
    nativeHistory: typeof nativeHistory;
}): void;
export {};
//# sourceMappingURL=undo-history.d.ts.map