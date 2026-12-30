/**
 * Web (mobile-browser) viewport helpers for the Sheet's keyboard handling.
 *
 * On real iOS Safari (verified on-device, iOS 26) the soft keyboard shrinks
 * BOTH `window.visualViewport.height` AND `window.innerHeight` — neither is the
 * stable layout viewport. Measured during a keyboard open: visualViewport
 * 714 -> 404, innerHeight 714 -> 561 (it wobbles), but
 * `document.documentElement.clientHeight` holds rock-steady at 714 the whole
 * time (open, mid-keyboard, and close). So clientHeight IS the stable layout
 * viewport, and we derive everything from it:
 *   - keyboard resize height = clientHeight - visualViewport.height (stays
 *     correct even as innerHeight drifts), so keyboard detection is stable.
 *   - keyboard bottom inset = clientHeight - (visualViewport.offsetTop +
 *     visualViewport.height), so Safari's focus pan doesn't over-lift the sheet.
 *   - the sheet's fit-mode position math reads clientHeight, so it never
 *     re-measures against a shrunk value; the frame can translate with the
 *     keyboard while keeping its natural fit height.
 */
export declare const MIN_KEYBOARD_HEIGHT = 80;
export declare function isEditableElement(el: Element | null): boolean;
/**
 * The stable layout-viewport height. document.documentElement.clientHeight is
 * unaffected by the soft keyboard on iOS Safari (unlike innerHeight /
 * visualViewport), so it stays constant while the keyboard animates in/out.
 */
export declare function getStableLayoutViewportHeight(): number;
/**
 * the largest the visible viewport can ever become on this device.
 *
 * iOS Safari grows the visible area as its top/bottom chrome (URL bar, toolbar,
 * the dynamic bottom safe area) retracts on scroll, so the current layout
 * viewport — document.documentElement.clientHeight — is not an upper bound: the
 * chrome can collapse and reveal area BELOW it. A sheet whose hidden/below-fold
 * region is sized against the current viewport then peeks back into view as the
 * page scrolls and Safari reveals more.
 *
 * So we track a session high-water mark across every measured viewport signal,
 * floored at the device screen height, so we never under-shoot even before any
 * chrome collapse has been observed. Used to push hidden/minimized sheet content
 * fully past the maximum the viewport could ever expose.
 */
export declare function trackSheetViewport(report?: (height: number) => void): () => void;
export declare function getMaxViewportHeight(): number;
export declare function getVisibleViewportHeight(): number;
export declare function getWebKeyboardResizeHeight(): number;
export declare function getWebVisualViewportOffsetTop(): number;
/**
 * bottom layout inset hidden below the visual viewport. When Safari pans the
 * visual viewport during focus, offsetTop reduces the bottom-hidden area.
 */
export declare function getWebKeyboardBottomInset(): number;
export declare function dismissEditable(): void;
export declare function observeSheetKeyboard(update: (editable: boolean) => void): (() => void) | undefined;
export declare function observeFocusedInput(schedule: () => void): () => void;
export declare function revealFocusedInput(host: unknown, occludedHeight: number): number | undefined;
export declare function suspendSheetSelection(): () => void;
export declare function sheetEscapeTarget(host: unknown): {
    doc: React.ComponentRef<'span'>['ownerDocument'];
    listen(escape: (event: KeyboardEvent) => void): () => void;
};
type SheetScroller = NonNullable<ParentNode['parentElement']>;
export declare function sheetScrollEvent(node: SheetScroller, y: number): {
    nativeEvent: {
        contentOffset: {
            x: number;
            y: number;
        };
        contentSize: {
            height: number;
            width: number;
        };
        layoutMeasurement: {
            height: number;
            width: number;
        };
    };
    timeStamp: number;
};
export declare function sheetContains(host: SheetScroller, target: unknown): boolean;
export {};
//# sourceMappingURL=sheet-viewport.d.ts.map