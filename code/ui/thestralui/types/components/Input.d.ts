import { type ComponentSize, type GetProps, type ThestralUIComponent } from '@thestralui/core';
import { Input as UiInput } from '@thestralui/input';
export type InputSize = ComponentSize | boolean;
type Field = typeof UiInput.__tama;
type SizedField = ThestralUIComponent<Field[0], Field[1], Field[2], Field[3], {
    size?: InputSize;
}, Field[5]>;
export declare const Input: SizedField;
export declare const TextArea: SizedField;
export type InputProps = GetProps<typeof Input>;
export type TextAreaProps = GetProps<typeof TextArea>;
export {};
//# sourceMappingURL=Input.d.ts.map