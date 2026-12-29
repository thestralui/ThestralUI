export declare function scrollRegion<Style>({ style: styleProp, bounces, overScrollMode, }: {
    style?: Style;
    bounces?: boolean;
    overScrollMode?: 'auto' | 'always' | 'never';
}, hasRegion: boolean, platform: string): {
    frame: Style | undefined;
    scrollStyle: Style | undefined;
    overScrollMode: "always" | "auto" | "never" | undefined;
};
//# sourceMappingURL=scroll-region.d.ts.map