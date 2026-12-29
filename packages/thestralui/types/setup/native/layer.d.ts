import { type ReactNode } from 'react';
type Escape = () => void;
export type NativeLayerProps = {
    layer: 'inline' | 'portal';
    children?: ReactNode;
    handlers?: Set<Escape>;
    onEscape?: Escape;
    containsFocus?: boolean;
    title: string;
};
export declare function createNativeLayer(controlHost: (name: 'CommandScope') => React.ComponentType<Record<string, unknown>> | null, getNativeCapabilities: () => {
    platform: string;
    modules: {
        ThestralBehaviours?: unknown;
    };
}): (props: NativeLayerProps) => ReactNode;
export {};
//# sourceMappingURL=layer.d.ts.map