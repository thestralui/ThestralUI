import type { ComponentType, ReactNode } from 'react';
import type { SelectItemRegistry } from './selectionController.js';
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
export declare function useRenderedSelectValue(_value: ReactNode): void;
export type VoiceOverTriggerProps = {
    registry: SelectItemRegistry;
    selection: readonly string[];
};
export declare const VoiceOverTrigger: ComponentType<VoiceOverTriggerProps> | null;
//# sourceMappingURL=NativeSelectPicker.d.ts.map