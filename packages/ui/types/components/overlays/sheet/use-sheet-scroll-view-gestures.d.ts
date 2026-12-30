import type { ScrollViewRef } from '../../layout/scroll-view/index.js';
import type { ScrollBridge } from './sheet.types.js';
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
//# sourceMappingURL=use-sheet-scroll-view-gestures.d.ts.map