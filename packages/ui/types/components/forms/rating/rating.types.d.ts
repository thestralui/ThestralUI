import type { Edit, Value } from '../../control.types.js';
export type RatingProps = Edit & Value<number | null> & {
    /** Number of stars, an integer from 1 to 10. Defaults to five. */
    max?: number;
    /** The smallest selectable rating. Defaults to one whole star. */
    step?: 1 | 0.5;
    /** Offer a separate action to return to null. Defaults to false. */
    clearable?: boolean;
};
//# sourceMappingURL=rating.types.d.ts.map