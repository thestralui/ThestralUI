import type { ComponentRef, KeyboardEvent } from 'react';
import type { NativeScrollEvent } from '../types/native/index.js';
export declare let MIN_KEYBOARD_HEIGHT: 80;
export declare let getStableLayoutViewportHeight: () => number;
export declare function bindSheetViewportHeight(measure: typeof getStableLayoutViewportHeight): void;
export declare let trackSheetViewport: (report?: (height: number) => void) => () => void;
export declare let getMaxViewportHeight: () => number;
export declare let getVisibleViewportHeight: () => number;
export declare let getWebKeyboardResizeHeight: () => number;
export declare let getWebVisualViewportOffsetTop: () => number;
export declare let getWebKeyboardBottomInset: () => number;
export declare let dismissEditable: () => void;
export declare let observeSheetKeyboard: (update: (editable: boolean) => void) => (() => void) | undefined;
export declare let observeFocusedInput: (schedule: () => void) => () => void;
export declare let revealFocusedInput: (host: unknown, occludedHeight: number) => number | undefined;
export declare let suspendSheetSelection: () => () => void;
export declare let sheetEscapeTarget: (host: unknown) => {
    doc: ComponentRef<'span'>['ownerDocument'];
    listen(escape: (event: KeyboardEvent['nativeEvent']) => void): () => void | undefined;
};
type SheetScroller = ComponentRef<'span'>;
export declare let sheetScrollEvent: (node: SheetScroller, y: number) => {
    nativeEvent: Pick<NativeScrollEvent, 'contentOffset' | 'contentSize' | 'layoutMeasurement'>;
    timeStamp: number;
};
export declare let sheetContains: (host: SheetScroller, target: unknown) => boolean;
export declare function bindStylingPortsSheetViewport(host: {
    MIN_KEYBOARD_HEIGHT: typeof MIN_KEYBOARD_HEIGHT;
    getStableLayoutViewportHeight: typeof getStableLayoutViewportHeight;
    trackSheetViewport: typeof trackSheetViewport;
    getMaxViewportHeight: typeof getMaxViewportHeight;
    getVisibleViewportHeight: typeof getVisibleViewportHeight;
    getWebKeyboardResizeHeight: typeof getWebKeyboardResizeHeight;
    getWebVisualViewportOffsetTop: typeof getWebVisualViewportOffsetTop;
    getWebKeyboardBottomInset: typeof getWebKeyboardBottomInset;
    dismissEditable: typeof dismissEditable;
    observeSheetKeyboard: typeof observeSheetKeyboard;
    observeFocusedInput: typeof observeFocusedInput;
    revealFocusedInput: typeof revealFocusedInput;
    suspendSheetSelection: typeof suspendSheetSelection;
    sheetEscapeTarget: typeof sheetEscapeTarget;
    sheetScrollEvent: typeof sheetScrollEvent;
    sheetContains: typeof sheetContains;
}): void;
export {};
//# sourceMappingURL=sheet-viewport.d.ts.map