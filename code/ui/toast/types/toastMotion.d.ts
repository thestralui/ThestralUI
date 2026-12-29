type Wrapper = NonNullable<ParentNode['parentElement']>;
export declare function moveToast(element: Wrapper, x: number, y: number, resetOpacity?: boolean): void;
export declare function animateSpring(element: Wrapper, fromX: number, fromY: number, toX: number, toY: number, config: {
    damping?: number;
    stiffness?: number;
    mass?: number;
    initialVelocityX?: number;
    initialVelocityY?: number;
    fadeOut?: boolean;
}, onComplete?: () => void): () => void;
export {};
//# sourceMappingURL=toastMotion.d.ts.map