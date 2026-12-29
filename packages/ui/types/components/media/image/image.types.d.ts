import type * as Host from '../../../styling/types/native/index.js';
import type { FlatStyleValue, ThestralUIElement } from '../../../styling/types/types.js';
import type { ViewProps } from '../../../styling/View.js';
type RNImageType = typeof Host.Image;
type KeyofViewProps = keyof ViewProps;
type ImageEvent<Key extends 'onLoad' | 'onError'> = Parameters<NonNullable<Host.ImageProps[Key]>>[0] | React.SyntheticEvent<HTMLImageElement>;
export type ImageProps = Omit<ViewProps, 'style' | 'onLoad' | 'onError' | 'objectFit'> & {
    ref?: React.Ref<ThestralUIElement>;
    /** RDFa list marker. Use an empty string to emit the attribute. */
    inlist?: string;
    onLoad?(event: ImageEvent<'onLoad'>): void;
    onError?(event: ImageEvent<'onError'>): void;
    style?: ViewProps['style'] | Host.ImageProps['style'];
} & Omit<Host.ImageProps, KeyofViewProps | 'src' | 'source' | 'resizeMode' | 'style' | 'onLoad' | 'onError'> & {
    /**
     * The image source URL or require() result.
     * Preferred over `source` for better web alignment.
     */
    src?: string | number;
    /**
     * @deprecated
     * use src instead
     */
    source?: Host.ImageSourcePropType;
    /**
     * @deprecated
     * use objectFit instead
     */
    resizeMode?: Host.ImageResizeMode;
    /**
     * How the image should be resized to fit its container.
     * Maps to CSS object-fit on web and resizeMode on native.
     */
    objectFit?: FlatStyleValue<React.CSSProperties['objectFit']>;
    /**
     * How the image should be positioned within its container.
     * Maps to CSS object-position on web.
     * On native, requires expo-image or similar for full support.
     */
    objectPosition?: React.CSSProperties['objectPosition'];
} & Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'width' | 'height' | 'inlist' | 'style' | KeyofViewProps | keyof Host.ImageProps | 'src' | 'onLoad' | 'onError'>;
export type ImageType = React.FC<Partial<ImageProps>> & ImageStatics;
export type ImageStatics = {
    getSize: RNImageType['getSize'];
    getSizeWithHeaders: RNImageType['getSizeWithHeaders'];
    prefetch(url: string, onRequestId?: (requestId: number) => void): Promise<boolean>;
    prefetchWithMetadata: RNImageType['prefetchWithMetadata'];
    /** Cancels the request reported by the native prefetch callback. */
    abortPrefetch: Host.ImageAndroid['abortPrefetch'];
    queryCache: RNImageType['queryCache'];
};
export {};
//# sourceMappingURL=image.types.d.ts.map