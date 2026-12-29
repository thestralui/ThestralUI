import { NativeRefreshControl } from '../../../runtime/ports/refresh-control.js';
export declare function createPullToRefresh(getControl: () => React.ComponentProps<typeof NativeRefreshControl>['host']): (reload?: () => Promise<void>, onRefreshError?: (error: unknown) => void) => import("react").JSX.Element | undefined;
//# sourceMappingURL=use-pull-to-refresh.native.d.ts.map