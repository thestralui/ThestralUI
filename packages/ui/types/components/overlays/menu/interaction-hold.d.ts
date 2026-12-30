import { useConfiguration } from '../../../styling/ComponentContext.js';
import { type ReactNode } from 'react';
export declare function InteractionHold({ value, children, }: {
    value: NonNullable<ReturnType<typeof useConfiguration>['androidMenuHold']>;
    children: ReactNode;
}): import("react").FunctionComponentElement<Partial<import("../../../styling/typography/nativeTextMetrics.js").NativeTextContext & {
    androidMenuHold?: React.RefObject<boolean> & {
        resolve?: (event: import("../../../styling/types/types.js").GestureReponderEvent, childHoldDelay?: number) => void;
        cancel?: () => void;
    };
    largeText?: boolean;
    disableSSR?: boolean;
    inText: boolean;
    language: import("../../../styling/types/types.js").LanguageContextType | null;
    animationDriver: import("../../../styling/types/types.js").AnimationDriver | null;
    setParentFocusState: import("../../../styling/types/types.js").ComponentSetStateShallow | null;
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
    nativeOverlayRoot?: React.RefObject<import("../../../styling/types/types.js").ThestralUIElement | null>;
}> & {
    children?: ReactNode;
    scope?: string;
}>;
//# sourceMappingURL=interaction-hold.d.ts.map