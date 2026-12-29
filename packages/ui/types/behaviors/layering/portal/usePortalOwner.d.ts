import * as React from 'react';
import type { PortalProps } from './PortalProps.js';
import { initialDestination } from '../../../runtime/overlay/portal.js';
declare const ModalOwner: React.Context<string | null>;
export declare function usePortalOwner(propsIn: PortalProps, didHydrate: boolean, zIndex: number, useIsomorphicLayoutEffect: typeof React.useLayoutEffect): {
    owner: string | null;
    destination: ReturnType<typeof initialDestination>;
    sourceRef: React.RefCallback<React.ComponentRef<'template'>>;
    hostRef: React.RefCallback<React.ComponentRef<'span'>>;
};
export { ModalOwner };
//# sourceMappingURL=usePortalOwner.d.ts.map