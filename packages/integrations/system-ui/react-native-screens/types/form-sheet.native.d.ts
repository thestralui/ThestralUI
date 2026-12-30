import type { ComponentType } from 'react';
import type { FormSheetProps } from 'react-native-screens/experimental';
export type FormSheetHost = ComponentType<FormSheetProps & {
    skipNextAnimation?: boolean;
}>;
export declare function loadFormSheet(): {
    Host?: FormSheetHost;
} | {
    failure: string;
};
//# sourceMappingURL=form-sheet.native.d.ts.map