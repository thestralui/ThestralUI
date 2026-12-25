import type { ReactNode } from 'react';
import type { SelectDirection } from './types.js';
export type NativeSelectPickerProps = {
    children: ReactNode;
    selected: readonly string[];
    multiple: boolean;
    onChoose: (choice: string) => void;
    id?: string;
    size?: string | boolean;
    dir?: SelectDirection;
};
export declare function NativeSelectPicker(_props: NativeSelectPickerProps): null;
//# sourceMappingURL=NativeSelectPicker.d.ts.map