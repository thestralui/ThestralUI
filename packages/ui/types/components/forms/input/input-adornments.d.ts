import { Input as Editor } from './input.parts.js';
import type { InputProps } from './input.skin.js';
export type InputAdornments = {
    /** Decorative text at the logical start. Include meaningful units in the label. */
    prefix?: string;
    /** Decorative text at the logical end. */
    suffix?: string;
    /** A separate, keyboard-accessible button that never submits the form. */
    action?: {
        label: string;
        onPress: () => void;
        disabled?: boolean;
    };
};
export declare function AdornedInput({ prefix, suffix, action, size, ...rest }: InputProps & {
    ref?: React.Ref<React.ComponentRef<typeof Editor>>;
}): import("react").JSX.Element;
//# sourceMappingURL=input-adornments.d.ts.map