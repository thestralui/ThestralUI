import { type ComponentType } from 'react';
import type { NativeValue } from '@thestralui/core/controls/platform';
import * as System from './system.native.js';
export { isSystemGlassPlatform } from '@thestralui/ui/hooks/native-appearance';
export { useActionPresentation } from './system-actions.js';
export type { GlassExtraProps, GlassGroupExtraProps, GlassGroupProps, GlassProps, GlassButtonProps, } from '@thestralui/ui/components/surfaces/glass/glass.types';
type Override = {
    native?: NativeValue<'mobile' | 'ios' | 'android'>;
};
type Adaptive<C extends ComponentType<any>> = C & React.FC<React.ComponentProps<C> & Override>;
export declare const Glass: typeof System.Glass;
export declare const GlassButton: typeof System.GlassButton;
export declare const GlassBackdrop: Adaptive<typeof System.GlassBackdrop>;
export declare const PageIndicator: Adaptive<typeof System.PageIndicator>;
export declare const Map: Adaptive<typeof System.Map>;
export declare const PullDownButton: Adaptive<typeof System.PullDownButton>;
export declare const PopUpButton: Adaptive<typeof System.PopUpButton>;
export declare const ContextMenu: Adaptive<typeof System.ContextMenu>;
export declare const EditMenu: Adaptive<typeof System.EditMenu>;
export declare const ActionPresentationProvider: Adaptive<typeof System.ActionPresentationProvider>;
//# sourceMappingURL=index.native.d.ts.map