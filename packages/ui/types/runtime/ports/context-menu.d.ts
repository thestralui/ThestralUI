import type { ComponentRef, MouseEvent, PointerEvent } from 'react';
export declare let contextAnchor: (host: unknown, point: {
    x: number;
    y: number;
} | null) => ReturnType<ComponentRef<'span'>['getBoundingClientRect']>;
export declare let contextPointer: (event: unknown) => event is MouseEvent['nativeEvent'] | PointerEvent['nativeEvent'];
export declare let restoreContextTrigger: (host: unknown) => void;
export declare function bindContextMenu(host: {
    contextAnchor: typeof contextAnchor;
    contextPointer: typeof contextPointer;
    restoreContextTrigger: typeof restoreContextTrigger;
}): void;
//# sourceMappingURL=context-menu.d.ts.map