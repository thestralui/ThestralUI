import type { Layers } from '@thestralui/contracts/overlay/layers';
export declare let nextDismissalOrder: Layers['nextDismissalOrder'];
export declare let registerDismissal: Layers['registerDismissal'];
export declare let ownsDismissal: Layers['ownsDismissal'];
export declare function bindRuntimeOverlayDismissal(host: {
    nextDismissalOrder: typeof nextDismissalOrder;
    registerDismissal: typeof registerDismissal;
    ownsDismissal: typeof ownsDismissal;
}): void;
export declare let subscribeBack: (listener: () => boolean) => (() => void) | undefined;
export declare function bindBackHandler(subscribe: typeof subscribeBack): void;
//# sourceMappingURL=dismissal.d.ts.map