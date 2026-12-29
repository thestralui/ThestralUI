import * as Native from '../../../styling/ports/native-host.js';
export declare function enterKeyType(): "default" | "none";
export declare function useVoiceOver(): boolean;
export declare function PortraitImage(props: {
    uri: string;
    onError: () => void;
}): import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>>;
export { I18nManager, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions, } from '../../../styling/ports/native-host.js';
export declare function hideSearchKeyboard(row: Native.View, restoring?: boolean): boolean;
//# sourceMappingURL=navigation-primitives.native.d.ts.map