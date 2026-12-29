import * as Native from 'react-native';
export declare const enterKeyType: () => "default" | "none", useVoiceOver: () => boolean, PortraitImage: ({ uri, onError }: {
    uri: string;
    onError: () => void;
}) => import("react").ReactElement<{
    source: {
        uri: string;
    };
    accessible: boolean;
    alt: string;
    onError: () => void;
    style: {
        width: number | '100%';
        height: number | '100%';
    };
}, string | import("react").JSXElementConstructor<any>>;
export { I18nManager, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions, } from 'react-native';
export declare function hideSearchKeyboard(row: Native.View, restoring?: boolean): boolean;
//# sourceMappingURL=navigationPrimitives.native.d.ts.map