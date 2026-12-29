import type { ComponentRef } from 'react';
import type { Rect } from '@thestralui/contracts/overlay/positioning';
type Host = ComponentRef<'span'>;
type Viewport = NonNullable<Host['ownerDocument']['defaultView']>;
export declare let externalAnchor: (id: string | undefined) => Host | null | undefined;
export declare let readViewport: (view: Viewport) => {
    height: number;
    width: number;
    top: number;
    left: number;
    bottom: number;
};
export declare let isRightToLeft: (view: Viewport, trigger: Host | null) => boolean;
export declare let readAnchor: (trigger: Host | null) => ReturnType<ComponentRef<'span'>['getBoundingClientRect']> | undefined;
export declare let readPanelHeight: (panel: Host | null) => number;
export declare let observePlacement: (view: Viewport, trigger: Host | null, panel: Host | null, layout: () => void) => () => void;
export declare let placementView: (trigger: Host | null, panel: Host | null) => Viewport;
export declare let virtualAnchor: (rect: Partial<Rect>) => ReturnType<ComponentRef<'span'>['getBoundingClientRect']>;
export declare let activeAnchor: (anchor: Anchor | null | undefined) => boolean;
type Anchor = ReturnType<Host['ownerDocument']['querySelector']>;
export declare let hoverAnchor: (anchor: Anchor | undefined) => boolean;
export declare let returnPopoverFocus: (trigger: Host | null, beforeFocus?: () => void) => void;
export declare function bindPlacement(host: {
    externalAnchor: typeof externalAnchor;
    readViewport: typeof readViewport;
    isRightToLeft: typeof isRightToLeft;
    readAnchor: typeof readAnchor;
    readPanelHeight: typeof readPanelHeight;
    observePlacement: typeof observePlacement;
    placementView: typeof placementView;
    virtualAnchor: typeof virtualAnchor;
    activeAnchor: typeof activeAnchor;
    hoverAnchor: typeof hoverAnchor;
    returnPopoverFocus: typeof returnPopoverFocus;
}): void;
export {};
//# sourceMappingURL=placement.d.ts.map