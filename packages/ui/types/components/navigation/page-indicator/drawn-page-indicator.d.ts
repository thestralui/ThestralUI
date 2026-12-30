import { View } from '../../../styling/types/native-view.js';
import { type PageIndicatorProps } from './page-indicator.types.js';
export declare function DrawnPageIndicator(props: Parameters<typeof DrawnPageIndicatorContent>[0]): import("react").JSX.Element | null;
declare function DrawnPageIndicatorContent({ compact, androidActiveShape, count, page, onPageChange, accessibilityLabel, valueText, testID, direction, Frame, decorative, }: PageIndicatorProps & {
    Frame?: typeof View;
    decorative?: boolean;
}): import("react").JSX.Element | null;
export {};
//# sourceMappingURL=drawn-page-indicator.d.ts.map