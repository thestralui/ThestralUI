import type { TextProps } from '../styling/types/types.js';
export declare function labelTruncation({ ellipsis, numberOfLines }: Pick<TextProps, 'ellipsis' | 'numberOfLines'>, env: {
    largeText?: boolean;
}): {
    readonly textOverflow: 'ellipsis';
    readonly whiteSpace?: "nowrap" | undefined;
    readonly overflow?: "hidden" | undefined;
    readonly maxWidth?: "100%" | undefined;
} | undefined;
//# sourceMappingURL=label-truncation.d.ts.map