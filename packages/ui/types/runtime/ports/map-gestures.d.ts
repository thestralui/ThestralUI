import type { Contact } from '@thestralui/contracts/input/gestures';
type Move = {
    nativeEvent: {
        touches: readonly Pick<Contact, 'pageX' | 'pageY'>[];
    };
};
export declare let mapGestures: (pan: (x: number, y: number) => void, zoom: (step: number) => void) => {
    onStartShouldSetPanResponder: () => boolean;
    onPanResponderGrant: () => void;
    onPanResponderEnd: () => void;
    onPanResponderMove: (event: Move, gesture: {
        dx: number;
        dy: number;
    }) => void;
};
export declare function bindMapGestures(host: {
    mapGestures: typeof mapGestures;
}): void;
export {};
//# sourceMappingURL=map-gestures.d.ts.map