import type { RefProp, ThestralUIElement } from '@thestralui/core';
import { materialFrame } from './materialFrame.native.js';
import type { GlassProps } from './types.js';
export declare const SolidFrame: ReturnType<typeof materialFrame>;
export declare function FallbackGlass(props: Parameters<typeof FallbackGlassContent>[0]): import("react").JSX.Element | null;
declare function FallbackGlassContent({ glassStyle, tint, opaqueTint, interactive, surface, materialAppearance, children, ref, ...rest }: GlassProps & RefProp<ThestralUIElement>): import("react").JSX.Element;
export {};
//# sourceMappingURL=sameStyleSurface.native.d.ts.map