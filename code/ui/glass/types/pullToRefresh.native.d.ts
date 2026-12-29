import { NativeRefreshControl } from './refreshHost.js';
export declare function createPullToRefresh(getControl: () => React.ComponentProps<typeof NativeRefreshControl>['host']): (reload?: () => Promise<void>, onRefreshError?: (error: unknown) => void) => import("react").JSX.Element | undefined;
//# sourceMappingURL=pullToRefresh.native.d.ts.map