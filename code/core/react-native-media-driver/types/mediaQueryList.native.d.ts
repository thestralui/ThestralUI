import type { MediaQueryList } from "@thestralui/web";
type Listener = () => void;
export declare class NativeMediaQueryList implements MediaQueryList {
	private query;
	private listeners;
	private reducedMotionExpected;
	private disconnect?;
	constructor(query: string);
	addListener(listener: Listener): void;
	removeListener(listener: Listener): void;
	match(query: string, { width, height }: {
		width: number;
		height: number;
	}): boolean;
	get matches(): boolean;
	getSnapshot(): boolean;
}
export {};

//# sourceMappingURL=mediaQueryList.native.d.ts.map