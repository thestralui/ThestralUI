import type { ViewProps } from '../../../styling/View.js';
import type { StackZIndexProp } from '../z-index/types.js';
import { CSSProperties, ReactNode } from 'react';
export type PortalProps = {
    zIndex?: ViewProps['zIndex'];
    accessibilityElementsHidden?: boolean;
    accessibilityViewIsModal?: boolean;
    passThrough?: boolean;
    stackZIndex?: StackZIndexProp;
    children?: ReactNode;
    style?: CSSProperties;
    /**
     * Optional property just to indicate open and enable pointer-events
     */
    open?: boolean;
    onRequestClose?: () => void;
    /**
     * Web only: sets visibility:hidden on the portal host. Pass while the
     * content is closed and not animating out - iOS 26 Safari otherwise samples
     * the invisible full-viewport host to color the status-bar area white.
     */
    hidden?: boolean;
};
//# sourceMappingURL=PortalProps.d.ts.map