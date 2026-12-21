/**
 * Fit whole cells at the reading edge without shrinking any target or changing
 * scroll behavior. Add `extra` to each of the first `count` natural sizes.
 * A number describes a repeating size. For measured items, leave unknown
 * sizes undefined until layout. An underfilled finite list keeps its spacing.
 */
export declare function fitVisibleItems(viewport: number, minimum: number | readonly (number | undefined)[], gap?: number): {
    count: number;
    extra: number;
};
/**
 * Extra width to distribute at one end of a measured row when Android
 * reveals the first or last action flush with the viewport. Land halfway
 * into the gap so pixel rounding cannot expose the adjacent control.
 */
export declare function fitItemEdge(viewport: number, sizes: readonly (number | undefined)[], gap: number, edge: 'start' | 'end'): number;
type TabPage = {
    width: number;
    offset: number;
    gapAfter?: number;
};
/** Partition a measured strip into whole groups. Only the first group uses
 * the outer inset. Later groups sit between two separators, so selecting a
 * neighbour never leaves an earlier label cut in half at the reading edge.
 * Offsets are logical in either writing direction. Keep freely scrolling
 * natural sizes until every label has a usable measurement. Supply the
 * Android pixel ratio to align full-page advances. Use gapAfter, when set,
 * for the rendered separator and for the recycler's cell extent.
 */
export declare function fitTabPages(viewport: number, minimum: readonly (number | undefined)[], gap: number, pixelRatio?: number): TabPage[] | undefined;
export {};
//# sourceMappingURL=fitVisibleItems.d.ts.map