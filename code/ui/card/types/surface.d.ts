import type { FlatStyleValue } from '@thestralui/web';
import type { CardProps } from './Card.js';
export type SurfaceCardProps = Omit<CardProps, 'variant'> & {
    filled?: FlatStyleValue<boolean>;
    rounded?: boolean;
    elevated?: FlatStyleValue<boolean>;
    outlined?: FlatStyleValue<boolean>;
    interactive?: FlatStyleValue<boolean>;
};
export declare function getSurfaceCardProps(_props: SurfaceCardProps): CardProps | null;
export declare function getSurfaceFill(_props: SurfaceCardProps): string | undefined;
//# sourceMappingURL=surface.d.ts.map