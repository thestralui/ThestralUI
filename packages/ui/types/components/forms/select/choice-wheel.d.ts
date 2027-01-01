import { type WheelOption } from './choice-wheel.model.js';
type ChoiceWheelProps = {
    options: readonly WheelOption[];
    value: string;
    onValueChange(value: string): void;
    label: string;
    direction?: 'ltr' | 'rtl';
    locale?: string;
    disabled?: boolean;
    readOnly?: boolean;
    testID?: string;
    compact?: boolean;
};
export declare function ChoiceWheel(props: ChoiceWheelProps): import("react").JSX.Element;
export {};
//# sourceMappingURL=choice-wheel.d.ts.map