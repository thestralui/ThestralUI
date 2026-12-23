import { type ReactNode } from 'react';
import type { SelectDirection } from './types.js';
export declare function NativeSelectPicker({ children, selected, multiple, onChoose, id, dir, }: {
    children: ReactNode;
    selected: readonly string[];
    multiple: boolean;
    onChoose: (choice: string) => void;
    id?: string;
    dir?: SelectDirection;
}): import("react").JSX.Element;
//# sourceMappingURL=NativeSelectPicker.d.ts.map