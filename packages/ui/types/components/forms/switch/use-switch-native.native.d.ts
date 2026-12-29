import * as React from 'react';
import { Switch as NativeSwitch } from '../../../styling/ports/native-host.js';
import type { UseSwitchNativeProps } from './switch.types.js';
/**
 * native version - handles registerFocusable and renders NativeSwitch when appropriate
 */
export declare function useSwitchNative(props: UseSwitchNativeProps & {
    direction?: 'rtl' | 'ltr';
    ref?: React.Ref<React.ComponentRef<typeof NativeSwitch>>;
}): React.ReactNode | null;
export declare function useThumbDirection(direction: 'ltr' | 'rtl' | undefined): {
    rtl: boolean;
    trackRef: undefined;
};
//# sourceMappingURL=use-switch-native.native.d.ts.map