import type { ComponentType } from 'react';
import type { SafeAreaMetrics } from '@thestralui/contracts/environment/insets';
export declare let getListener: (platform: string) => ComponentType<{
    onChange(metrics: SafeAreaMetrics): void;
}> | undefined;
export declare function bindListener(host: {
    getListener: typeof getListener;
}): void;
//# sourceMappingURL=listener.d.ts.map