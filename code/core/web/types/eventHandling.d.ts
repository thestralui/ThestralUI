/**
 * Web event handling - maps RN-style events to DOM events
 */
import type { ThestralUIComponentStateRef } from './types.js';
import type { ThestralUIComponentEvents } from './interfaces/ThestralUIComponentEvents.js';
type EventKeys = keyof ThestralUIComponentEvents;
type EventLikeObject = {
    [key in EventKeys]?: any;
};
export declare function getWebEvents<E extends EventLikeObject>(events: E, instance: Pick<ThestralUIComponentStateRef, 'webPress'>, hostProps: Record<string, any>, webStyle?: boolean): {
    [x: string]: any;
    onMouseEnter: any;
    onMouseLeave: any;
    onFocus: any;
    onBlur: any;
};
export declare function wrapWithGestureDetector(content: any, _gesture: any, _stateRef: {
    current: any;
}, _isHOC?: boolean, _isCompositeComponent?: boolean, _hasRealPressEvents?: boolean): any;
export declare function useEvents(_events: any, _viewProps: any, _stateRef: {
    current: any;
}, _staticConfig: any, _isHOC?: boolean, _isInsideNativeMenu?: boolean, _debugName?: string | null, _hasRealPressEvents?: boolean): null;
export {};
//# sourceMappingURL=eventHandling.d.ts.map