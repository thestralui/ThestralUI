/**
 * Web event handling - maps RN-style events to DOM events
 */
type PressInstance = {
    webPress?: {
        active?: boolean;
        touchId?: number;
        cancel?: (event: Event) => void;
        lastTouch?: number;
        suppressClick?: boolean;
        timer?: ReturnType<typeof setTimeout>;
        onLongPress?: (event: any) => void;
    };
};
type EventLikeObject = {
    onBlur?: (event: any) => void;
    onFocus?: (event: any) => void;
    onLongPress?: (event: any) => void;
    onMouseEnter?: (event: any) => void;
    onMouseLeave?: (event: any) => void;
    onPress?: (event: any) => void;
    onPressIn?: (event: any) => void;
    onPressOut?: (event: any) => void;
};
export declare function getWebEvents<E extends EventLikeObject>(events: E, instance: PressInstance, hostProps: Record<string, any>, webStyle?: boolean): {
    [x: string]: ((event: any) => void) | undefined;
    onMouseEnter: ((event: any) => void) | undefined;
    onMouseLeave: ((event: any) => void) | undefined;
    onFocus: ((event: any) => void) | undefined;
    onBlur: ((event: any) => void) | undefined;
};
export declare function wrapWithGestureDetector(content: any, _gesture: any, _stateRef: {
    current: any;
}, _isHOC?: boolean, _isCompositeComponent?: boolean, _hasRealPressEvents?: boolean): any;
export declare function useEvents(_events: any, _viewProps: any, _stateRef: {
    current: any;
}, _staticConfig: any, _isHOC?: boolean, _isInsideNativeMenu?: boolean, _debugName?: string | null, _hasRealPressEvents?: boolean): null;
export {};
//# sourceMappingURL=eventHandling.d.ts.map