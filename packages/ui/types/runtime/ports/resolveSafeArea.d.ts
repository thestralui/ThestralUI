import type { SafeAreaInsets } from '@thestralui/contracts/environment/insets';
export declare let expandSafeAreaValue: (key: string, direction?: unknown, insets?: SafeAreaInsets | null) => Array<[string, string | number]> | undefined;
export declare function bindResolveSafeArea(host: {
    expandSafeAreaValue: typeof expandSafeAreaValue;
}): void;
//# sourceMappingURL=resolveSafeArea.d.ts.map