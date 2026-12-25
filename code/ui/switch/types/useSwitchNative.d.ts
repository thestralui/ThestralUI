import type { UseSwitchNativeProps } from './types.js';
/**
 * web version - no-op, native switch logic handled in .native.ts
 */
export declare function useSwitchNative(_props: UseSwitchNativeProps): React.ReactNode | null;
export declare function useThumbDirection(direction: 'ltr' | 'rtl' | undefined): {
    rtl: boolean;
    trackRef: ((node: unknown) => void) | undefined;
};
//# sourceMappingURL=useSwitchNative.d.ts.map