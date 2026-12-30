import type { Insets, SafeAreaMetrics } from '@thestralui/contracts/environment/insets';
import type { SafeAreaInsetsContext, useSafeAreaFrame } from 'react-native-safe-area-context';
interface SafeAreaContext extends Insets {
    context: typeof SafeAreaInsetsContext;
    initialMetrics: SafeAreaMetrics | null;
    useSafeAreaFrame: typeof useSafeAreaFrame;
}
export declare function createSafeAreaContext(): SafeAreaContext;
export {};
//# sourceMappingURL=index.d.ts.map