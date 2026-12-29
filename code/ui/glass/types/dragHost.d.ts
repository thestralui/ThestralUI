type PointerHost = Pick<HTMLDivElement, 'getBoundingClientRect' | 'setPointerCapture' | 'hasPointerCapture'>;
export declare function pointerBounds(target: PointerHost): DOMRect;
export declare function captureDrag(target: PointerHost, id: number, start: boolean): boolean;
export {};
//# sourceMappingURL=dragHost.d.ts.map