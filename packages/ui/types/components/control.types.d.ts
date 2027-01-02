import type { NativeValue } from '@thestralui/core/controls/platform';
import type { StyleProp, ViewStyle } from '../styling/ports/native-host.js';
import type { TypographyRole } from '../styling/typography/typographyTokens.js';
import type { SystemFieldProps } from './forms/input/input-control-types.js';
export type Look = {
    native?: NativeValue;
    direction?: 'ltr' | 'rtl';
    locale?: string;
    testID?: string;
};
export type Frame = Look & {
    style?: StyleProp<ViewStyle>;
};
export type Named = Frame & {
    label: string;
};
export type Edit = Named & SystemFieldProps & {
    name?: string;
    required?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    typographyRole?: TypographyRole;
    onFocus?: () => void;
    onBlur?: () => void;
};
export type Value<T> = {
    value?: T;
    defaultValue?: T;
    onValueChange?: (next: T) => void;
};
//# sourceMappingURL=control.types.d.ts.map