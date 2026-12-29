type Swipe = {
    translationX: number;
    translationY: number;
    velocityX: number;
    velocityY: number;
};
export declare function swipeGesture(Gesture: any, isHorizontal: boolean, activation: number, callbacks: {
    start(): void;
    change(event: Swipe): void;
    end(event: Swipe, success: boolean): void;
    finalize(): void;
}): any;
export {};
//# sourceMappingURL=swipeGesture.d.ts.map