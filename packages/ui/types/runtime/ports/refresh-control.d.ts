import type { ComponentProps, JSXElementConstructor, ReactElement } from 'react';
import type { Hosts } from '@thestralui/contracts/rendering/host';
type RefreshProps = ComponentProps<Hosts['RefreshControl']>;
export declare let NativeRefreshControl: (props: RefreshProps & {
    host: JSXElementConstructor<RefreshProps>;
}) => ReactElement;
export declare function bindRefreshControl(host: {
    NativeRefreshControl: typeof NativeRefreshControl;
}): void;
export {};
//# sourceMappingURL=refresh-control.d.ts.map