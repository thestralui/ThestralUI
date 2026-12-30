import type { ComponentRef, SyntheticEvent } from 'react';
import type { Rect } from '@thestralui/contracts/overlay/positioning';
export declare let sizeSelectList: (list: ComponentRef<'span'>, width: number) => void;
export declare let arrowHeight: (arrow: ComponentRef<'span'> | null) => number;
export declare let selectOverflow: (list: ComponentRef<'span'>, up: boolean) => number;
export declare let observeSelectPosition: (reference: unknown, update: () => void) => () => void;
export declare let revealSelectOption: (host: ComponentRef<'span'> | null | undefined) => void;
export declare let clearSelectHeight: (host: ComponentRef<'span'>) => void;
export declare let optionLayout: (node: ComponentRef<'span'>) => Rect;
export declare let observeSelectArrows: (owner: ComponentRef<'span'>, button: ComponentRef<'span'>, update: () => void, release: () => void, getOverflowAncestors: (element: ComponentRef<'span'>) => SyntheticEvent['target'][]) => () => void;
export declare let selectListWidth: (host: ComponentRef<'span'> | null | undefined) => number;
export declare let scrollSelectList: (element: ComponentRef<'span'>, pixelsToScroll: number, scrollUp: boolean) => boolean;
export declare function bindSelectLayout(host: {
    sizeSelectList: typeof sizeSelectList;
    arrowHeight: typeof arrowHeight;
    selectOverflow: typeof selectOverflow;
    observeSelectPosition: typeof observeSelectPosition;
    revealSelectOption: typeof revealSelectOption;
    clearSelectHeight: typeof clearSelectHeight;
    optionLayout: typeof optionLayout;
    observeSelectArrows: typeof observeSelectArrows;
    selectListWidth: typeof selectListWidth;
    scrollSelectList: typeof scrollSelectList;
}): void;
//# sourceMappingURL=select-layout.d.ts.map