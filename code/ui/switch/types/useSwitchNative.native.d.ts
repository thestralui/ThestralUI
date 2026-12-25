import * as React from 'react';
import { Switch as NativeSwitch } from 'react-native';
import type { UseSwitchNativeProps } from './types.js';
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
//# sourceMappingURL=useSwitchNative.native.d.ts.map