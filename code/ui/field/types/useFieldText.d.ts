import type { RNTextProps } from '@thestralui/core';
export declare function useFieldText(_children: React.ReactNode, label: string | undefined, authored: string | undefined, onTextLayout: RNTextProps['onTextLayout']): {
    text: string | undefined;
    onTextLayout: ((event: import("@thestralui/react-native-types").NativeSyntheticEvent<import("@thestralui/react-native-types").TextLayoutEventData>) => void) | undefined;
};
export declare function useErrorAnnouncement(_message?: string): void;
//# sourceMappingURL=useFieldText.d.ts.map