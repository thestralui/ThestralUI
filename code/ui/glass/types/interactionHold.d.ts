import { useConfiguration } from '@thestralui/core';
import { type ReactNode } from 'react';
export declare function InteractionHold({ value, children, }: {
    value: NonNullable<ReturnType<typeof useConfiguration>['androidMenuHold']>;
    children: ReactNode;
}): import("react").FunctionComponentElement<Partial<import("@thestralui/web/types/helpers/nativeTextMetrics").NativeTextContext & {
    androidMenuHold?: React.RefObject<boolean> & {
        resolve?: (event: import("@thestralui/core").GestureReponderEvent, childHoldDelay?: number) => void;
        cancel?: () => void;
    };
    largeText?: boolean;
    disableSSR?: boolean;
    inText: boolean;
    language: import("@thestralui/web/types/types").LanguageContextType | null;
    animationDriver: import("@thestralui/core").AnimationDriver | null;
    setParentFocusState: import("@thestralui/web/types/types").ComponentSetStateShallow | null;
    insets?: {
        top: number;
        right: number;
        bottom: number;
        left: number;
    } | null;
} & {
    fieldsetDisabled?: boolean;
    pressAxis?: 'row' | 'column';
    pressGap?: number;
    nativeOverlayRoot?: React.RefObject<import("@thestralui/core").ThestralUIElement | null>;
}> & {
    children?: ReactNode;
    scope?: string;
}>;
//# sourceMappingURL=interactionHold.d.ts.map