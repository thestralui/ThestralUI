import type { ComponentType } from 'react';
import type { ImageProps, ImageStatics } from './types.js';
type GetProps<T> = T extends ComponentType<infer P> ? P : never;
export type CreateImageOptions<C extends ComponentType<any>> = {
    /**
     * The underlying image component to use.
     * Can be React Native Image, expo-image, react-native-fast-image, or any compatible component.
     */
    Component: C;
    /**
     * Map objectFit CSS values to the component's resize mode prop.
     * Default maps to React Native's resizeMode.
     */
    mapObjectFitToResizeMode?: (objectFit: string) => string;
    /**
     * The prop name used for resize mode.
     * Default: 'resizeMode' (React Native)
     * expo-image uses: 'contentFit'
     */
    resizeModePropName?: string;
    /**
     * The prop name used for object position.
     * Default: undefined (React Native doesn't support it)
     * expo-image uses: 'contentPosition'
     */
    objectPositionPropName?: string;
    /**
     * Custom source transformation.
     * Useful for expo-image which has a different source format.
     */
    transformSource?: (props: {
        src?: string | number;
        source?: any;
        width?: any;
        height?: any;
    }) => any;
};
type ImageAdapterProps<P> = Omit<ImageProps, 'source'> & Omit<P, keyof ImageProps> & {
    source?: ImageProps['source'] | ('source' extends keyof P ? P['source'] : never);
};
type ImageAdapter<C extends ComponentType<any>> = React.FC<ImageAdapterProps<GetProps<C>>> & Pick<C, Extract<keyof C, keyof ImageStatics>>;
/**
 * Create a custom Image component with a pluggable underlying implementation.
 *
 * @example
 * Using with expo-image
 * import { Image as ExpoImage } from 'expo-image'
 * import { createImage } from '@thestralui/image'
 *
 * export const Image = createImage({
 *   Component: ExpoImage,
 *   resizeModePropName: 'contentFit',
 *   objectPositionPropName: 'contentPosition',
 * })
 *
 * Now you get all expo-image props (transition, placeholder, etc.)
 * plus ThestralUI's unified API (src, objectFit, objectPosition)
 * <Image
 *   src="https://example.com/photo.jpg"
 *   objectFit="cover"
 *   transition={300}
 *   placeholder={blurhash}
 * />
 */
export declare function createImage<C extends ComponentType<any>>(options: CreateImageOptions<C>): ImageAdapter<C>;
export {};
//# sourceMappingURL=createImage.d.ts.map