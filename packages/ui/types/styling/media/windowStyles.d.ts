import type { SafeAreaInsets } from '@thestralui/contracts/environment/insets';
export declare function bindWindowStyles(subscribe: (update: () => void) => () => void, current: () => string, insetsContext: () => unknown): {
    useWindowStyles: (enabled: boolean) => void;
    useLocalInsets: () => SafeAreaInsets | null | undefined;
};
//# sourceMappingURL=windowStyles.d.ts.map