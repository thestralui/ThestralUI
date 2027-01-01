import type { ComponentProps } from 'react';
import type { Value } from '../../control.types.js';
import { Input } from './input.skin.js';
export type BoundInputProps = Omit<ComponentProps<typeof Input>, 'value' | 'defaultValue' | 'onChange' | 'onInput' | 'onChangeText' | 'ref'> & Value<string>;
/** A single text value for Field and Form, with Input's skin and focus events. */
export declare function BoundInput({ value, defaultValue, onValueChange, onFocus, onBlur, ...props }: BoundInputProps): import("react").JSX.Element;
//# sourceMappingURL=bound-input.d.ts.map