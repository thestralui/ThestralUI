import type { ComponentType, ReactNode, Ref } from 'react';
type Frame = {
    children?: ReactNode;
    style?: unknown;
};
export interface Backdrop {
    subscribe(listener: () => void): () => void;
    getMode(): string;
}
export interface Effects<Host = unknown> {
    BlurTargetView?: ComponentType<Frame & {
        ref?: Ref<Host>;
    }>;
    BlurView?: ComponentType<Frame & {
        intensity: number;
        tint?: string;
        blurMethod?: string;
        blurTarget?: {
            current: Host | null;
        };
        materialColor?: number;
        blurOverlay?: number;
    }>;
    backdrop?: Backdrop;
}
export {};
//# sourceMappingURL=effects.d.ts.map