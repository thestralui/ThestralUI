import type { GestureResponderEvent, ScrollViewInstance as RNScrollView } from '../../../styling/ports/native-host.js';
import type { ScrollBridge } from './sheet.types.js';
interface UseSheetScrollViewGesturesProps {
    scrollRef: React.RefObject<RNScrollView | null>;
    scrollBridge: ScrollBridge;
    hasScrollableContent: boolean;
    scrollEnabled: boolean;
    setScrollEnabled: (enabled: boolean, lockTo?: number) => void;
}
/**
 * Native gesture handling for Sheet ScrollView.
 * Returns responder props for the ScrollView component.
 */
export declare function useSheetScrollViewGestures({ scrollBridge, hasScrollableContent, scrollEnabled, setScrollEnabled, }: UseSheetScrollViewGesturesProps): {
    onResponderRelease: () => void;
    onTouchStart: (e: GestureResponderEvent) => void;
    onMoveShouldSetResponder: (e: GestureResponderEvent) => boolean;
    onResponderMove: (e: GestureResponderEvent) => void;
};
export {};
//# sourceMappingURL=use-sheet-scroll-view-gestures.native.d.ts.map