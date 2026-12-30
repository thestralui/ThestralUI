import type { RNTextProps } from '../../../styling/types/RNExclusiveTypes.js';
export declare function useFieldText(_children: React.ReactNode, label: string | undefined, authored: string | undefined, onTextLayout: RNTextProps['onTextLayout']): {
    text: string | undefined;
    onTextLayout: ((event: import("../../../styling/types/native/index.js").NativeSyntheticEvent<import("../../../styling/types/native/index.js").TextLayoutEventData>) => void) | undefined;
};
export declare function useErrorAnnouncement(_message?: string): void;
//# sourceMappingURL=use-field-text.d.ts.map