import type { LayoutValue } from "./contracts/layout.js";
export type { LayoutValue } from "./contracts/layout.js";
import { type ReactNode, type RefObject } from "react";
export declare const LayoutMeasurementController: ({ disable, children }: {
	disable: boolean;
	children: ReactNode;
}) => ReactNode;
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
export declare function enable(): void;
export declare const getElementLayoutEvent: (nodeRect: DOMRectReadOnly, parentRect: DOMRectReadOnly, node?: HTMLElement) => LayoutEvent;
export declare function registerLayoutNode(node: HTMLElement, onChange: () => void, disableKey?: string): () => void;
export declare function useElementLayout(ref: RefObject<ThestralUIComponentStatePartial>, onLayout?: ((e: LayoutEvent) => void) | null): void;
export declare const getBoundingClientRectAsync: (node: HTMLElement | null) => Promise<DOMRectReadOnly | false>;
export declare const measureNode: (node: HTMLElement, relativeTo?: HTMLElement | null) => Promise<null | LayoutValue>;
export type MeasureInWindowCb = (x: number, y: number, width: number, height: number) => void;
export type MeasureCb = (x: number, y: number, width: number, height: number, pageX: number, pageY: number) => void;
export type WindowLayout = {
	pageX: number;
	pageY: number;
	width: number;
	height: number;
};
export declare const measure: (node: HTMLElement, callback: MeasureCb) => Promise<LayoutValue | null>;
export declare const createMeasure: (node: HTMLElement) => ((callback: MeasureCb) => Promise<LayoutValue | null>);
export declare const measureInWindow: (node: HTMLElement, callback: MeasureInWindowCb) => Promise<WindowLayout | null>;
export declare const createMeasureInWindow: (node: HTMLElement) => ((callback: MeasureInWindowCb) => Promise<WindowLayout | null>);
export declare const measureLayout: (node: HTMLElement, relativeNode: HTMLElement, callback: MeasureCb) => Promise<LayoutValue | null>;
export declare const createMeasureLayout: (node: HTMLElement) => ((relativeTo: HTMLElement, callback: MeasureCb) => Promise<LayoutValue | null>);

//# sourceMappingURL=index.d.ts.map