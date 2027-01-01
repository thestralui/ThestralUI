import { type ComponentSize, type GetProps, type ThestralUIComponent } from '../../../styling/types/types.js';
import { type InputAdornments } from './input-adornments.js';
export type { InputAdornments } from './input-adornments.js';
import { Input as UiInput, TextArea as UiTextArea } from '@thestralui/ui/components/forms/input/index';
export type InputSize = ComponentSize | boolean;
type SizedField<Field extends typeof UiInput.__tama | typeof UiTextArea.__tama, Extra = {}> = ThestralUIComponent<Field[0], Field[1], Field[2] & Extra, Field[3], {
    size?: InputSize;
}, Field[5]>;
export declare const Input: SizedField<typeof UiInput.__tama, InputAdornments>;
type TextAreaCall = typeof UiTextArea extends {
    (props: infer Primary): unknown;
    (props: never): unknown;
} ? React.FunctionComponent<Primary & {
    size?: InputSize;
}> : unknown;
export declare const TextArea: TextAreaCall & SizedField<typeof UiTextArea.__tama>;
export type InputProps = GetProps<typeof Input>;
export type TextAreaProps = GetProps<typeof TextArea>;
//# sourceMappingURL=input.skin.d.ts.map