import type { RNTextProps } from '@thestralui/core';
import { type ReactNode } from 'react';
export declare function useFieldText(children: ReactNode, label: string | undefined, authored: string | undefined, onTextLayout: RNTextProps['onTextLayout']): {
    text: string | undefined;
    onTextLayout: ((event: import("@thestralui/react-native-types").NativeSyntheticEvent<import("@thestralui/react-native-types").TextLayoutEventData>) => void) | undefined;
};
export declare function useErrorAnnouncement(message?: string): void;
//# sourceMappingURL=useFieldText.native.d.ts.map