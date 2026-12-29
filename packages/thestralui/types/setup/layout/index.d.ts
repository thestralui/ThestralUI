import type { ReactNode, RefObject } from 'react';
import type { LayoutValue, MeasureInWindowCb, MeasureCb, WindowLayout } from '@thestralui/contracts/rendering/layout';
export type { LayoutValue, MeasureInWindowCb, MeasureCb, WindowLayout, } from '@thestralui/contracts/rendering/layout';
type ThestralUIComponentStatePartial = {
    host?: any;
};
export type LayoutEvent = {
    nativeEvent: {
        layout: LayoutValue;
        target: any;
    };
    timeStamp: number;
};
export declare const LayoutMeasurementController: (props: {
    disable: boolean;
    children: ReactNode;
}) => ReactNode;
export declare function useElementLayout(ref: RefObject<ThestralUIComponentStatePartial>, onLayout?: ((e: LayoutEvent) => void) | null): void;
export declare function enable(): void;
export declare function registerLayoutNode(node: HTMLElement, onChange: () => void, disableKey?: string): () => void;
export declare const getElementLayoutEvent: (nodeRect: DOMRectReadOnly, parentRect: DOMRectReadOnly, node?: HTMLElement) => LayoutEvent;
export declare const getBoundingClientRectAsync: (node: HTMLElement | null) => Promise<DOMRectReadOnly | false>;
export declare const measureNode: (node: HTMLElement, relativeTo?: HTMLElement | null) => Promise<null | LayoutValue>;
export declare const measure: (node: HTMLElement, callback: MeasureCb) => Promise<LayoutValue | null>;
export declare const createMeasure: (node: HTMLElement) => ((callback: MeasureCb) => Promise<LayoutValue | null>);
export declare const measureInWindow: (node: HTMLElement, callback: MeasureInWindowCb) => Promise<WindowLayout | null>;
export declare const createMeasureInWindow: (node: HTMLElement) => ((callback: MeasureInWindowCb) => Promise<WindowLayout | null>);
export declare const measureLayout: (node: HTMLElement, relativeNode: HTMLElement, callback: MeasureCb) => Promise<LayoutValue | null>;
export declare const createMeasureLayout: (node: HTMLElement) => ((relativeTo: HTMLElement, callback: MeasureCb) => Promise<LayoutValue | null>);
//# sourceMappingURL=index.d.ts.map