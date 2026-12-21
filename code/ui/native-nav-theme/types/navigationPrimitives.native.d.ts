import { type View } from 'react-native';
export declare function hideSearchKeyboard(row: View, restoring?: boolean): boolean;
export declare function focusSelectedTab(view: View): (() => void) | undefined;
export declare function enterKeyType(): "default" | "none";
export declare function useVoiceOver(): boolean;
export declare function PortraitImage({ uri, onError }: {
    uri: string;
    onError: () => void;
}): import("react").FunctionComponentElement<Omit<import("react-native").ImageProps, "ref"> & {
    ref?: React.Ref<import("react-native").HostInstance> | undefined;
}>;
export { I18nManager, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions, } from 'react-native';
//# sourceMappingURL=navigationPrimitives.native.d.ts.map