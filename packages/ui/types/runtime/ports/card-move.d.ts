import type { ComponentRef, KeyboardEvent } from 'react';
export declare let cardMoveHost: {
    ownerOf: (control: ComponentRef<'span'>) => ComponentRef<'span'>['ownerDocument'];
    observe(doc: ComponentRef<'span'>['ownerDocument'], sync: () => void): () => void;
    announce(doc: ComponentRef<'span'>['ownerDocument']): void;
    listenForCancel(doc: ComponentRef<'span'>['ownerDocument'], cancel: () => void): () => void;
};
export declare let observeCommands: (dispatch: (key: string, event: KeyboardEvent['nativeEvent']) => void) => () => void;
export declare function bindCardMove(host: {
    cardMoveHost: typeof cardMoveHost;
    observeCommands: typeof observeCommands;
}): void;
//# sourceMappingURL=card-move.d.ts.map