import type { MessageCatalog } from '../../../behaviors/messages/MessageProvider.js';
export declare function getNextSortedValues(prevValues: number[] | undefined, nextValue: number, atIndex: number): number[];
export declare function convertValueToPercentage(value: number, min: number, max: number): number;
/**
 * Returns a label for each thumb when there are two or more thumbs
 */
export declare function getLabel(index: number, totalValues: number, messages: MessageCatalog): string | undefined;
/**
 * Given a `values` array and a `nextValue`, determine which value in
 * the array is closest to `nextValue` and return its index.
 *
 * @example
 * // returns 1
 * getClosestValueIndex([10, 30], 25);
 */
export declare function getClosestValueIndex(values: number[], nextValue: number): number;
/**
 * Offsets the thumb centre point while sliding to ensure it remains
 * within the bounds of the slider when reaching the edges
 */
export declare function getThumbInBoundsOffset(width: number, left: number, direction: number): number;
/** Check sorted neighbours without rounding an authored off-grid thumb onto a tick. */
export declare function hasMinStepsBetweenValues(values: number[], steps: number, step?: number): boolean;
export declare function snapValueToStep(value: number, min: number, step: number, rounding?: 'nearest' | 'floor'): number;
export declare function linearScale(input: readonly [number, number], output: readonly [number, number]): (value: number) => number;
export declare function getDecimalCount(value: number): number;
export declare function roundValue(value: number, decimalCount: number): number;
//# sourceMappingURL=slider.helpers.d.ts.map