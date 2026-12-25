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
//# sourceMappingURL=surface.d.ts.map