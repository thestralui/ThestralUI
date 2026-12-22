import { View } from '@thestralui/core';
import { type PageIndicatorProps } from './pageIndicatorModel.js';
export declare function DrawnPageIndicator(props: Parameters<typeof DrawnPageIndicatorContent>[0]): import("react").JSX.Element | null;
declare function DrawnPageIndicatorContent({ compact, androidActiveShape, count, page, onPageChange, accessibilityLabel, valueText, testID, direction, Frame, decorative, }: PageIndicatorProps & {
    Frame?: typeof View;
    decorative?: boolean;
}): import("react").JSX.Element | null;
export {};
//# sourceMappingURL=DrawnPageIndicator.d.ts.map