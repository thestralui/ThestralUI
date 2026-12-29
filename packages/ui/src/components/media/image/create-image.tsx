import { createStyledHOC } from '../../../styling/createStyledHOC'
import { styled } from '../../../styling/styled'
import { stylePropsView } from '../../../styling/helpers'
import { View } from '../../../styling/View'
import { Text } from '../../../styling/Text'
import { isAndroid } from '../../../runtime/environment'
import { wrapChildrenInText } from '../../typography/text'
import type { ComponentType } from 'react'
import type { ImageResizeMode } from '../../../styling/types/native'
import type { ImageProps, ImageStatics } from './image.types'
import { resolveSourceSet } from './resolve-source-set'
import { fitImage, isNativeImage, IntrinsicImage, imageHost } from './fit-image'

const imageStyles = { ...stylePropsView, objectFit: true, objectPosition: true }

type GetProps<T> = T extends ComponentType<infer P> ? P : never

export type CreateImageOptions<C extends ComponentType<any>> = {
  /**
   * The underlying image component to use.
   * Can be React Native Image, expo-image, react-native-fast-image, or any compatible component.
   */
  Component: C
  /**
   * Map objectFit CSS values to the component's resize mode prop.
   * Default maps to React Native's resizeMode.
   */
  mapObjectFitToResizeMode?: (objectFit: string) => string
  /**
   * The prop name used for resize mode.
   * Default: 'resizeMode' (React Native)
   * expo-image uses: 'contentFit'
   */
  resizeModePropName?: string
  /**
   * The prop name used for object position.
   * Default: undefined (React Native doesn't support it)
   * expo-image uses: 'contentPosition'
   */
  objectPositionPropName?: string
  /**
   * Custom source transformation.
   * Useful for expo-image which has a different source format.
   */
  transformSource?: (props: {
    src?: string | number
    source?: any
    width?: any
    height?: any
  }) => any
}

const defaultObjectFitMap = (objectFit: string): ImageResizeMode => {
  switch (objectFit) {
    case 'fill':
      return 'stretch'
    case 'none':
      return 'none'
    case 'scale-down':
      return 'center'
    case 'contain':
      return 'contain'
    default:
      return 'cover'
  }
}

const defaultTransformSource = (props: {
  src?: string | number
  source?: any
  width?: any
  height?: any
}) => {
  const { src, source } = props
  return typeof src === 'string' ? (src ? { uri: src } : source) : (src ?? source)
}

type ImageAdapterProps<P> = Omit<ImageProps, 'source'> &
  Omit<P, keyof ImageProps> & {
    source?: ImageProps['source'] | ('source' extends keyof P ? P['source'] : never)
  }

type ImageAdapter<C extends ComponentType<any>> = React.FC<
  ImageAdapterProps<GetProps<C>>
> &
  Pick<C, Extract<keyof C, keyof ImageStatics>>

/**
 * Create a custom Image component with a pluggable underlying implementation.
 *
 * @example
 * Using with expo-image
 * import { Image as ExpoImage } from 'expo-image'
 * import { createImage } from './index'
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
export function createImage<C extends ComponentType<any>>(
  options: CreateImageOptions<C>
): ImageAdapter<C> {
  const {
    Component,
    mapObjectFitToResizeMode,
    resizeModePropName = 'resizeMode',
    objectPositionPropName,
    transformSource = defaultTransformSource,
  } = options

  // Props that should pass directly to the underlying component without ThestralUI processing
  const inlinePropsSet = new Set([
    'src',
    'source',
    'placeholder',
    'transition',
    'contentFit',
    'contentPosition',
    'cachePolicy',
    'recyclingKey',
    'allowDownscaling',
    'autoplay',
    'blurRadius',
    'priority',
    'placeholderContentFit',
    'responsivePolicy',
    'onLoadStart',
    'onProgress',
    'onLoadEnd',
  ])

  // Resolve the style exactly once, in the styled frame. The adapter receives
  // the same dimensions as the host, after variants, tokens and style pieces.
  function imageAdapter(Host: ComponentType<any>) {
    return function ImageHost({ src, source, style, ...rest }: Record<string, any>) {
      const frame = Array.isArray(style) ? Object.assign({}, ...style) : { ...style }
      const finalProps: Record<string, any> = {
        ...rest,
        source: transformSource({
          src,
          source,
          width: frame.width,
          height: frame.height,
        }),
        style: frame,
      }
      // Native style expansion lowers CSS fit to RN resizeMode. Convert back
      // for adapters that take CSS values instead of a native resize mode.
      const mode = frame.resizeMode
      const fit =
        frame.objectFit ??
        (mode === 'stretch' ? 'fill' : mode === 'center' ? 'scale-down' : mode)
      if (fit) {
        finalProps[resizeModePropName] = mapObjectFitToResizeMode
          ? mapObjectFitToResizeMode(fit)
          : resizeModePropName === 'contentFit'
            ? fit
            : (mode ?? defaultObjectFitMap(fit))
      }
      if (objectPositionPropName && frame.objectPosition != null) {
        finalProps[objectPositionPropName] = frame.objectPosition
      }
      if (process.env.THESTRALUI_TARGET === 'native') {
        delete frame.resizeMode
        delete frame.objectPosition
      }
      if (rest.srcSet) resolveSourceSet?.(Component, finalProps)
      fitImage?.(Component, finalProps)
      if (isNativeImage?.(Component)) {
        // React Native treats every non-null alt, even an empty string, as
        // an instruction to make the image accessible.
        const label =
          finalProps['aria-label'] ?? finalProps.accessibilityLabel ?? finalProps.alt
        if (finalProps.alt === '') {
          delete finalProps.alt
          if (!label) finalProps.accessible ??= false
        }
        if (label) {
          finalProps.accessibilityLabel = label
          finalProps.accessibilityRole ??= 'image'
          finalProps.accessible ??= true
        }
        const { children, style, ...loader } = finalProps
        const Loader =
          isAndroid &&
          IntrinsicImage &&
          (loader.resizeMode ?? style.resizeMode) === 'none'
            ? IntrinsicImage
            : Host
        if (Loader === IntrinsicImage) loader.imageHost = Host
        if (children != null && typeof children !== 'boolean') {
          const {
            width,
            height,
            objectFit,
            objectPosition,
            tintColor,
            resizeMode,
            ...container
          } = style
          return (
            <View width={width} height={height} style={container}>
              <Loader
                {...loader}
                style={{
                  objectFit,
                  objectPosition,
                  tintColor,
                  resizeMode,
                  borderRadius: container.borderRadius,
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                }}
              />
              {wrapChildrenInText(Text, { children })}
            </View>
          )
        }
        return <Loader {...loader} style={style} />
      }
      return <Host {...finalProps} />
    }
  }
  const ImageHost = Object.assign(imageAdapter(Component), {
    createAnimatedHost(wrap: (host: ComponentType<any>) => ComponentType<any>) {
      return imageAdapter(wrap(imageHost?.(Component) ?? Component))
    },
  })

  const StyledImage = styled(
    ImageHost,
    { displayName: 'Image' },
    { inlineProps: inlinePropsSet, validStyles: imageStyles }
  )

  const ImageComponent = createStyledHOC(StyledImage, (props: ImageProps, ref) => {
    const {
      style,
      objectFit,
      objectPosition,
      tintColor,
      fetchPriority,
      onLoad,
      onError,
      ...rest
    } = props as any
    if (process.env.THESTRALUI_TARGET !== 'web') {
      delete rest.decoding
      delete rest.elementTiming
      delete rest.fetchpriority
      delete rest.isMap
      delete rest.loading
      delete rest.sizes
      delete rest.useMap
    }
    const finalProps: any = {
      ...rest,
      ...(process.env.THESTRALUI_TARGET === 'web' &&
        fetchPriority != null && { fetchPriority }),
      style: [{ objectFit, objectPosition, tintColor }, style],
    }

    // Overlay the browser fields without copying or mutating the native
    // synthetic event. Keep its payload, currentTarget and event methods.
    // Custom hosts may call either callback without an event.
    const normalizedEvent = (event: any, type: string, target?: object) =>
      Object.create(event && typeof event === 'object' ? event : null, {
        type: { value: type, enumerable: true },
        ...(target && { target: { value: target, enumerable: true } }),
      })

    if (onLoad) {
      finalProps.onLoad = (e: any) => {
        const source = e?.nativeEvent?.source ?? e?.source ?? e?.nativeEvent ?? e
        onLoad(
          normalizedEvent(e, 'load', {
            naturalHeight: source?.height,
            naturalWidth: source?.width,
          })
        )
      }
    }

    if (onError) {
      finalProps.onError = (event: unknown) => onError(normalizedEvent(event, 'error'))
    }

    return <StyledImage ref={ref} {...finalProps} />
  })

  for (const method of [
    'getSize',
    'getSizeWithHeaders',
    'prefetch',
    'prefetchWithMetadata',
    'abortPrefetch',
    'queryCache',
  ] as const) {
    const implementation = (Component as Partial<ImageStatics>)[method]
    if (typeof implementation === 'function') {
      Object.assign(ImageComponent, { [method]: implementation.bind(Component) })
    }
  }
  return ImageComponent as unknown as ImageAdapter<C>
}
