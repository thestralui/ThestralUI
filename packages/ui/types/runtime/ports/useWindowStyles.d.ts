import type { SafeAreaInsets } from '@thestralui/contracts/environment/insets';
export declare let useWindowStyles: (enabled: boolean) => void;
export declare let useLocalInsets: () => SafeAreaInsets | null | undefined;
export declare function bindUseWindowStyles(host: {
    useWindowStyles: typeof useWindowStyles;
    useLocalInsets: typeof useLocalInsets;
}): void;
//# sourceMappingURL=useWindowStyles.d.ts.map