import { type ElementType } from 'react';
type ImageLoad = {
    currentTarget: unknown;
    nativeEvent: {
        source: {
            width: number;
            height: number;
            uri?: string;
        };
    };
};
type ImageHost = {
    fitImage?(tag: number): Promise<void>;
};
type Fit = (value: unknown, props: Record<string, unknown>) => {
    size: number;
    origin: number;
} | undefined;
export declare function fitNativeImage<Event extends ImageLoad>(props: Record<string, any>, androidMediaSize: Fit, readHost: () => ImageHost | undefined, findNodeHandle: (node: Event['currentTarget']) => number | null | undefined): void;
export declare function createIntrinsicImage(View: ElementType): ({ imageHost, style, source, onLoad, ...props }: Record<string, any>) => import("react").ReactElement<any, string | import("react").JSXElementConstructor<any>>;
export {};
//# sourceMappingURL=nativeImage.d.ts.map