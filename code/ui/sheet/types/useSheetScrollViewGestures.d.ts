import type { ScrollViewRef } from '@thestralui/scroll-view';
import type { ScrollBridge } from './types.js';
interface UseSheetScrollViewGesturesProps {
    scrollRef: React.RefObject<ScrollViewRef | null>;
    scrollBridge: ScrollBridge;
    hasScrollableContent: boolean;
    scrollEnabled: boolean;
    setScrollEnabled: (enabled: boolean, lockTo?: number) => void;
    onManualScroll?: (node: React.ComponentRef<'span'>, y: number) => void;
}
export declare function useSheetScrollViewGestures({ scrollRef, scrollBridge, hasScrollableContent, onManualScroll, }: UseSheetScrollViewGesturesProps): {};
export {};
//# sourceMappingURL=useSheetScrollViewGestures.d.ts.map