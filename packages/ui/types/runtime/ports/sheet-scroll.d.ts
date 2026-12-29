import type { ComponentRef, TouchEvent } from 'react';
type ScrollHost = ComponentRef<'span'>;
export declare let sheetScroll: (node: ScrollHost) => {
    enableScroll: () => void;
    disableScroll(): void;
    readonly offset: number;
    readonly maximum: number;
    update(offset: number): boolean;
    observe(start: (event: TouchEvent['nativeEvent']) => void, move: (event: TouchEvent['nativeEvent']) => void, end: () => void): () => void;
};
export declare function bindSheetScroll(host: {
    sheetScroll: typeof sheetScroll;
}): void;
export {};
//# sourceMappingURL=sheet-scroll.d.ts.map