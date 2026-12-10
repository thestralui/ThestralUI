import * as native from 'react-native';
export declare function getBaseViews(): {
    View: (props: Omit<native.ViewProps, "ref"> & {
        ref?: React.Ref<native.ViewInstance> | undefined;
    }) => React.ReactNode;
    Text: (props: Omit<native.TextProps, "ref"> & {
        ref?: React.Ref<native.TextInstance> | undefined;
    }) => React.ReactNode;
    TextAncestor: any;
    NativeText: any;
    StyleSheet: typeof native.StyleSheet;
    Pressable: (props: Omit<native.PressableProps, "ref"> & {
        ref?: React.Ref<native.PressableInstance> | undefined;
    }) => React.ReactNode;
    isRTL: boolean;
    getPixelRatio: typeof native.PixelRatio.get;
};
//# sourceMappingURL=getBaseViews.native.d.ts.map