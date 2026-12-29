import type { DragEvent } from 'react';
export declare function dragTransfer(value?: string, onDrop?: (value: string) => void, onDragChange?: (dragging: boolean) => void): {
    draggable: boolean | undefined;
    onDragStart: ((event: DragEvent<HTMLDivElement>) => void) | undefined;
    onDragEnd: (() => void | undefined) | undefined;
    onDragOver: ((event: DragEvent<HTMLDivElement>) => void) | undefined;
    onDrop: ((event: DragEvent<HTMLDivElement>) => void) | undefined;
};
//# sourceMappingURL=drag-transfer.d.ts.map