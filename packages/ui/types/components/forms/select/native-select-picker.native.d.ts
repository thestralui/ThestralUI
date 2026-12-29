import { type ReactNode } from 'react';
import type { NativeSelectPickerProps, VoiceOverTriggerProps } from './native-select-picker.js';
export declare function NativeSelectPicker({ children, selected, multiple, onChoose, id, dir, size, }: NativeSelectPickerProps): import("react").JSX.Element;
export declare function useRenderedSelectValue(value: ReactNode): void;
declare function Trigger({ registry, selection, ...props }: VoiceOverTriggerProps): import("react").JSX.Element | null;
export declare const VoiceOverTrigger: typeof Trigger | null;
export {};
//# sourceMappingURL=native-select-picker.native.d.ts.map