import { type ComponentType, type PropsWithChildren } from 'react';
import type { SwipeActionProps } from './gestureTypes.js';
type TouchSample = {
    nativeEvent: {
        touches: readonly unknown[];
    };
};
type SwipeHost = ComponentType<PropsWithChildren<{
    title: string;
    systemImage?: string;
    destructive: boolean;
    rowLabel?: string;
    rowID?: string;
    accessible?: boolean;
    selectable?: boolean;
    onOpen?: () => void;
    onActivate(): void;
    onRowSwipe?(): void;
    onTouchStartCapture?(event: TouchSample): void;
    onTouchCancelCapture?(): void;
    onTouchEndCapture?(event: TouchSample): void;
}>>;
export declare function createSwipeActionRow(Swipe: SwipeHost | null, isAndroid: boolean): ({ children, action, fallback, onOpen, label, testID, }: SwipeActionProps) => import("react").JSX.Element;
export {};
//# sourceMappingURL=SwipeActionRow.d.ts.map