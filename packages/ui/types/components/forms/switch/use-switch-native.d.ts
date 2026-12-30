import type { UseSwitchNativeProps } from './switch.types.js';
/**
 * web version - no-op, native switch logic handled in .native.ts
 */
export declare function useSwitchNative(_props: UseSwitchNativeProps): React.ReactNode | null;
export declare function useThumbDirection(direction: 'ltr' | 'rtl' | undefined): {
    rtl: boolean;
    trackRef: ((node: unknown) => void) | undefined;
};
//# sourceMappingURL=use-switch-native.d.ts.map