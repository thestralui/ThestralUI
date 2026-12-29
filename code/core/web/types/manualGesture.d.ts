type MenuPointer = {
    id: number;
    absoluteX: number;
    absoluteY: number;
    x?: number;
    y?: number;
};
type MenuTouch = {
    numberOfTouches: number;
    changedTouches?: MenuPointer[];
};
declare class MenuPressObserver {
    begin: (event?: unknown) => void;
    end: (event?: unknown, fire?: boolean) => void;
    private origin?;
    private pressEvent;
    private accepts;
    down: (event: MenuTouch) => void;
    move: (event: MenuTouch) => void;
    up: (event: MenuTouch) => void;
    cancel: () => void;
}
export declare function observeMenuPress(Gesture: any, beginPress: MenuPressObserver['begin'], endPress: MenuPressObserver['end']): any;
export declare function observePress(Gesture: any, beginPress: MenuPressObserver['begin'], endPress: MenuPressObserver['end']): any;
export {};
//# sourceMappingURL=manualGesture.d.ts.map