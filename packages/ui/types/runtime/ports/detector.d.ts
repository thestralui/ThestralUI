import type { ComponentType, ReactElement, ReactNode } from 'react';
export declare let wrapGesture: (detector: ComponentType<{
    gesture: unknown;
    children?: ReactNode;
}>, gesture: unknown, children: ReactElement) => ReactElement;
export declare function bindDetector(host: {
    wrapGesture: typeof wrapGesture;
}): void;
//# sourceMappingURL=detector.d.ts.map