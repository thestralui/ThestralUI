import type { Edit, Value } from '../../control.types.js';
/** An opaque sRGB color. Accepted values are lowercase #rrggbb strings. */
export type ColorPickerProps = Edit & Value<string> & {
    /** Size the Android system button to its contents. Defaults to false. */
    androidFitContent?: boolean;
};
//# sourceMappingURL=color-picker.types.d.ts.map