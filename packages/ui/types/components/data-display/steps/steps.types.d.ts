import type { Named } from '../../control.types.js';
export type Milestone = {
    id: string;
    title: string;
    detail: string;
    at?: Date;
};
export type MilestoneListProps = Named & {
    entries: readonly Milestone[];
    loading?: boolean;
    error?: string;
    emptyText?: string;
    onRetry?: () => void;
};
export type StepsProps = MilestoneListProps & {
    /** Number finished, starting at zero. The next item is current. */
    completed: number;
    /** Horizontal steps stack when space is tight or text is enlarged. */
    orientation?: 'vertical' | 'horizontal';
    currentLabel?: string;
    completedLabel?: string;
    pendingLabel?: string;
};
//# sourceMappingURL=steps.types.d.ts.map