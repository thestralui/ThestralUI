import type { Look } from '../../control.types.js';
import type { GaugeProps as Meter } from './gauge.model.js';
export type Reading = Omit<Meter, 'direction' | 'tint'>;
export type GaugeProps = Look & Reading & {
    tint?: string;
};
export type GaugeGroupProps = Look & {
    readings: readonly Reading[];
    spacing: number;
    minHeight?: number;
    tint?: string;
    loading?: boolean;
    error?: string;
    emptyText?: string;
};
//# sourceMappingURL=adaptive-gauge.types.d.ts.map