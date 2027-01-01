import type { Edit, Value } from '../../control.types.js';
export type StepperProps = Edit & Value<number> & {
    /** The first legal value and the origin of the step grid. Defaults to zero. */
    min?: number;
    /** Inclusive upper bound. Defaults to 100. */
    max?: number;
    /** Positive distance between values. Defaults to one. */
    step?: number;
    /** Keep the spoken value when hiding the visible number. */
    showValue?: boolean;
};
//# sourceMappingURL=stepper.types.d.ts.map