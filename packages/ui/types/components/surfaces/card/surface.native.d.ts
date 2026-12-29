import type { CardProps } from './card.parts.js';
import type { SurfaceCardProps } from './surface.js';
export declare function getSurfaceCardProps({ native, filled, rounded, elevated, outlined, interactive, ...frame }: SurfaceCardProps): CardProps | null;
export declare function getSurfaceFill(props: SurfaceCardProps): `${string} dark:${string}` | undefined;
//# sourceMappingURL=surface.native.d.ts.map