import { type ComponentType } from 'react';
import type { NativeValue } from '@thestralui/core/controls/platform';
import type * as Drawn from '../../../actions/button/same-style-button.native.js';
type Override = {
    native?: NativeValue<'mobile' | 'ios' | 'android'>;
};
export type Adaptive<C extends ComponentType<any>> = C & React.FC<React.ComponentProps<C> & Override>;
type Family = Omit<typeof Drawn, 'useActionPresentation'> & {
    'Glass.Group': typeof Drawn.Glass.Group;
};
export declare function adaptive<C extends ComponentType<any>>(name: keyof Family, SystemComponent: C): Adaptive<C>;
export {};
//# sourceMappingURL=adaptive.native.d.ts.map