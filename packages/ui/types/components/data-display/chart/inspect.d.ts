import type { ChartProps } from './chart.model.js';
import type { Series } from './projection.model.js';
type WindowProps = {
    start: number;
    size: number;
    total: number;
    locale?: string;
    system: boolean;
    move: (start: number) => void;
};
export declare function Interval({ start, size, total, system, locale, move }: WindowProps): import("react").JSX.Element | null;
export declare function DataDisclosure({ points, system, label, xAxisLabel, yAxisLabel, locale, testID, }: Pick<ChartProps, 'label' | 'xAxisLabel' | 'yAxisLabel' | 'locale' | 'testID'> & {
    points: Series['points'];
    system: boolean;
}): import("react").JSX.Element;
export {};
//# sourceMappingURL=inspect.d.ts.map