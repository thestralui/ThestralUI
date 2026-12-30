import { type ComponentType } from 'react';
import type { NativeValue } from '@thestralui/core/controls/platform';
import * as System from './system.native.js';
import { GlassBackdrop as SystemBackdrop } from '../glass-backdrop.native.js';
export { isSystemGlassPlatform } from '../../../../hooks/native-appearance.js';
export { useActionPresentation } from '../system-actions.js';
export type { GlassExtraProps, GlassGroupExtraProps, GlassGroupProps, GlassProps, GlassButtonProps, } from '../glass.types.js';
type Override = {
    native?: NativeValue<'mobile' | 'ios' | 'android'>;
};
type Adaptive<C extends ComponentType<any>> = C & React.FC<React.ComponentProps<C> & Override>;
export declare const Glass: typeof System.Glass;
export declare const GlassButton: typeof System.GlassButton;
export declare const GlassBackdrop: Adaptive<typeof SystemBackdrop>;
export declare const PageIndicator: Adaptive<typeof System.PageIndicator>;
export declare const Map: Adaptive<typeof System.Map>;
export declare const PullDownButton: Adaptive<typeof System.PullDownButton>;
export declare const PopUpButton: Adaptive<typeof System.PopUpButton>;
export declare const ContextMenu: Adaptive<typeof System.ContextMenu>;
export declare const EditMenu: Adaptive<typeof System.EditMenu>;
export declare const ActionPresentationProvider: Adaptive<typeof System.ActionPresentationProvider>;
//# sourceMappingURL=index.native.d.ts.map