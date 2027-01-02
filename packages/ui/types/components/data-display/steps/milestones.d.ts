import { type ReactNode } from 'react';
import type { MilestoneListProps } from './steps.types.js';
export declare function uniqueMilestones(entries: MilestoneListProps['entries']): import("./steps.types.js").Milestone[];
type Props = MilestoneListProps & {
    system: boolean;
    children?: ReactNode;
    current?: number;
    orientation?: 'vertical' | 'horizontal';
    marker?: (index: number) => ReactNode;
    describe?: (index: number) => string;
};
export declare function Milestones(props: Props): import("react").JSX.Element;
export {};
//# sourceMappingURL=milestones.d.ts.map