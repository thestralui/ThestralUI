type Swipe = {
    translationX: number;
    translationY: number;
    velocityX: number;
    velocityY: number;
};
export declare let swipeGesture: <Gesture>(Gesture: {
    Pan(): Gesture;
}, isHorizontal: boolean, activation: number, callbacks: {
    start(): void;
    change(event: Swipe): void;
    end(event: Swipe, success: boolean): void;
    finalize(): void;
}) => Gesture;
export declare function bindSwipe(host: {
    swipeGesture: typeof swipeGesture;
}): void;
export {};
//# sourceMappingURL=swipe.d.ts.map