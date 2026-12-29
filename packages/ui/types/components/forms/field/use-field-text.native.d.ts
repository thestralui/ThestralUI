import type { RNTextProps } from '../../../styling/types/RNExclusiveTypes.js';
import { type ReactNode } from 'react';
export declare function useFieldText(children: ReactNode, label: string | undefined, authored: string | undefined, onTextLayout: RNTextProps['onTextLayout']): {
    text: string | undefined;
    onTextLayout: ((event: import("../../../styling/types/native/index.js").NativeSyntheticEvent<import("../../../styling/types/native/index.js").TextLayoutEventData>) => void) | undefined;
};
export declare function useErrorAnnouncement(message?: string): void;
//# sourceMappingURL=use-field-text.native.d.ts.map