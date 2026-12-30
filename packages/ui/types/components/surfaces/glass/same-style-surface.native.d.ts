import type { RefProp } from '../../../runtime/refs/compose-refs.js';
import type { ThestralUIElement } from '../../../styling/types/types.js';
import { materialFrame } from './material-frame.native.js';
import type { GlassProps } from './glass.types.js';
export declare const SolidFrame: ReturnType<typeof materialFrame>;
export declare function FallbackGlass(props: Parameters<typeof FallbackGlassContent>[0]): import("react").JSX.Element | null;
declare function FallbackGlassContent({ glassStyle, tint, opaqueTint, interactive, surface, materialAppearance, children, ref, ...rest }: GlassProps & RefProp<ThestralUIElement>): import("react").JSX.Element;
export {};
//# sourceMappingURL=same-style-surface.native.d.ts.map