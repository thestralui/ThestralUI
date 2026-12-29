import { type ComponentType, type ReactNode } from 'react';
import type { NativeLayerProps } from './layer.js';
export declare function createControlView<Name extends string>(controlHost: <Props extends object>(name: Name) => ComponentType<Props> | null, selectTriggerHost: <Props extends object>() => ComponentType<Props> | null, NativeLayer: (props: NativeLayerProps) => ReactNode): <Props extends object>(name: Name) => ComponentType<Props>;
//# sourceMappingURL=control-view.d.ts.map