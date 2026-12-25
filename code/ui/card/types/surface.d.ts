import type { FlatStyleValue } from '@thestralui/web';
import type { CardProps } from './Card.js';
export type SurfaceCardProps = Omit<CardProps, 'variant' | 'rounded'> & {
    filled?: FlatStyleValue<boolean>;
    rounded?: boolean;
    elevated?: FlatStyleValue<boolean>;
    outlined?: FlatStyleValue<boolean>;
    interactive?: FlatStyleValue<boolean>;
};
export declare function getSurfaceCardProps(_props: SurfaceCardProps): CardProps | null;
export declare function getSurfaceFill(_props: SurfaceCardProps): `${string} dark:${string}` | undefined;
//# sourceMappingURL=surface.d.ts.map