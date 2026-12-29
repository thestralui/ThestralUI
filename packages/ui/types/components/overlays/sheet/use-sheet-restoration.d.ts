/** Let the root restore a destination before its sheet owner mounts. */
export declare function hasSheetRestoration(key: string): boolean;
/** Keep navigation behind a restoring Android sheet out of the focus order.
 * Observe the actual task value, including writes rejected by a stale owner.
 */
export declare function useHasSheetRestoration(key: string): boolean;
/**
 * Read an editor's initial Android task snapshot and record subsequent changes.
 * Use a stable, screen-specific key and small JSON values, never credentials or
 * payment details. Pass null on dismissal. Other hosts start without a snapshot.
 */
export declare function useSheetRestoration<T>(key: string): readonly [T | null, (value: T | null) => void];
//# sourceMappingURL=use-sheet-restoration.d.ts.map