import { type ComponentType } from 'react';
export declare function scrollFocus<ViewProps extends object, SectionReaderProps extends object>(android: boolean, View: ComponentType<ViewProps>, controlHost: <Props extends object>(control: 'ScrollFocusRegion' | 'ReaderRevealGroup') => ComponentType<Props> | null, round: (height: number) => number): {
    mediaLayoutHeight: (height: number) => number;
    ScrollFocusRegion: ComponentType<ViewProps>;
    SectionReaderGroup: import("react").FunctionComponent<SectionReaderProps> | undefined;
};
//# sourceMappingURL=scroll-focus.d.ts.map