type PointerHost = Pick<HTMLDivElement, 'ownerDocument' | 'releasePointerCapture' | 'setPointerCapture'>;
export declare function capturePointer(target: PointerHost, id: number): void;
export declare function releaseCapture(target: PointerHost | null, id: number): void;
export declare function hasSelection(target: PointerHost): boolean;
export declare function blockSelection(target: PointerHost): () => void;
export declare function isInteractiveTarget(host: unknown): boolean;
export {};
//# sourceMappingURL=pointerCapture.d.ts.map