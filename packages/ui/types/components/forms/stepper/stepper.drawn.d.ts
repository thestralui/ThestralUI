import { type ComponentType } from 'react';
import type { StepperProps } from './stepper.types.js';
import type { SystemStepperProps } from './system-stepper.types.js';
export declare function SameStyleStepper(props: Omit<StepperProps, 'native'>): import("react").JSX.Element;
export declare function StepperBody({ Host, ...props }: StepperProps & {
    Host?: ComponentType<SystemStepperProps>;
}): import("react").JSX.Element;
//# sourceMappingURL=stepper.drawn.d.ts.map