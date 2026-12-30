import { type Adaptive } from './adaptive.native.js';
import * as System from './system.native.js';
import { GlassBackdrop as SystemBackdrop } from '../glass-backdrop.native.js';
export { isSystemGlassPlatform } from './system.native.js';
export { ActionPresentationProvider, ContextMenu, EditMenu, GlassButton, PopUpButton, PullDownButton, useActionPresentation, } from './actions.native.js';
export type { GlassExtraProps, GlassGroupExtraProps, GlassGroupProps, GlassProps, GlassButtonProps, } from '../glass.types.js';
export declare const Glass: typeof System.Glass;
export declare const GlassBackdrop: Adaptive<typeof SystemBackdrop>;
export declare const PageIndicator: Adaptive<typeof System.PageIndicator>;
export declare const Map: Adaptive<typeof System.Map>;
//# sourceMappingURL=index.native.d.ts.map