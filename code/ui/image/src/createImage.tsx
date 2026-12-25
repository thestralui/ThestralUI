import { createStyledHOC, getTokenValue, styled, View, Text } from '@thestralui/web'
import { wrapChildrenInText } from '@thestralui/text'
import type { ComponentType } from 'react'
import type { ImageResizeMode } from '@thestralui/react-native-types'
import type { ImageProps, ImageType } from './types'
import { resolveSourceSet } from './resolveSourceSet'
import { fitImage, isNativeImage } from './fitImage'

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
      return 'center'
    case 'scale-down':
      return 'contain'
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
  if (typeof src === 'string') {
    return {
      uri: src,
    }
  }
  if (source !== undefined && source !== null) return source
  if (src !== undefined && src !== null) return src
  return {
    uri: src,
  }
}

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
export function createImage<C extends ComponentType<any>>(
  options: CreateImageOptions<C>
) {
  const {
    Component,
    mapObjectFitToResizeMode = defaultObjectFitMap,
    resizeModePropName = 'resizeMode',
    objectPositionPropName,
    transformSource = defaultTransformSource,
  } = options

  // Props that should pass directly to the underlying component without ThestralUI processing
  const inlinePropsSet = new Set([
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

  const StyledImage = styled(
    Component as ComponentType<any>,
    {
      displayName: 'Image',
    },
    {
      inlineProps: inlinePropsSet,
    }
  )

  // Combined props: ImageProps (ThestralUI) + Component's native props
  type CombinedProps = ImageProps & Omit<GetProps<C>, keyof ImageProps>

  const ImageComponent = createStyledHOC(
    StyledImage,
    (incomingProps: CombinedProps, ref) => {
      const props = incomingProps as any
      const {
        src,
        source,
        width,
        height,
        borderRadius,
        objectFit,
        objectPosition,
        // web only props - filter out on native
        decoding,
        elementTiming,
        fetchPriority,
        fetchpriority,
        isMap,
        loading,
        sizes,
        useMap,
        onLoad,
        onError,
        ...rest
      } = props

      const resolvedWidth =
        typeof width === 'string' ? (getTokenValue(width as any, 'size') ?? width) : width
      const resolvedHeight =
        typeof height === 'string'
          ? (getTokenValue(height as any, 'size') ?? height)
          : height

      const finalSource = transformSource({
        src,
        source,
        width: resolvedWidth,
        height: resolvedHeight,
      })

      const incomingStyle = Array.isArray(rest.style)
        ? Object.assign({}, ...rest.style.flat())
        : rest.style

      const resolvedBorderRadius =
        typeof borderRadius === 'string'
          ? (getTokenValue(borderRadius as any, 'radius') ?? borderRadius)
          : borderRadius

      const finalProps: any = {
        ...rest,
        source: finalSource,
        ...(process.env.THESTRALUI_TARGET === 'web' &&
          fetchPriority != null && { fetchPriority }),
        style: {
          ...incomingStyle,
          ...(resolvedBorderRadius !== undefined && {
            borderRadius: resolvedBorderRadius,
          }),
          ...(resolvedWidth !== undefined && { width: resolvedWidth }),
          ...(resolvedHeight !== undefined && { height: resolvedHeight }),
          // RN 0.76+ reads objectFit from style natively on Image; harmless on older.
          // Also forwarded to the resize-mode prop below for back-compat / non-RN components.
          ...(objectFit !== undefined && { objectFit }),
          // RN doesn't currently read objectPosition from style; expo-image uses
          // contentPosition (handled via objectPositionPropName below). Forwarding
          // through style is a no-op there but matches CSS shape and is forward-compatible.
          ...(objectPosition !== undefined && { objectPosition }),
        },
      }

      if (finalProps.srcSet) resolveSourceSet?.(Component, finalProps)

      // Set resize mode / content fit
      if (objectFit) {
        finalProps[resizeModePropName] = mapObjectFitToResizeMode(objectFit)
      }

      // Add object position if supported (e.g. expo-image's contentPosition)
      if (objectPositionPropName && objectPosition) {
        finalProps[objectPositionPropName] = objectPosition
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
          const source = e?.nativeEvent?.source || e?.source || {}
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

      fitImage?.(Component, finalProps)
      // RN Image is a leaf. Keep custom loaders in control of their own
      // children, and resolve the source against the actual frame first.
      if (
        isNativeImage?.(Component) &&
        finalProps.children != null &&
        typeof finalProps.children !== 'boolean'
      ) {
        const { children, style, w, h, ...loader } = finalProps
        const {
          width,
          height,
          objectFit,
          objectPosition,
          tintColor,
          resizeMode,
          ...frame
        } = style
        return (
          <View width={width ?? w} height={height ?? h} style={frame}>
            <StyledImage
              {...loader}
              ref={ref}
              style={{
                objectFit,
                objectPosition,
                tintColor,
                resizeMode,
                borderRadius: frame.borderRadius,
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
      if (typeof finalProps.children === 'boolean' && isNativeImage?.(Component))
        delete finalProps.children
      return <StyledImage ref={ref} {...finalProps} />
    }
  ) as unknown as ImageType & React.FC<CombinedProps>

  // Add static methods if the component has them
  const comp = Component as any
  ImageComponent.getSize = comp.getSize || (() => {})
  ImageComponent.getSizeWithHeaders = comp.getSizeWithHeaders || (() => {})
  ImageComponent.prefetch = comp.prefetch || (() => {})
  ImageComponent.prefetchWithMetadata = comp.prefetchWithMetadata || (() => {})
  ImageComponent.abortPrefetch = comp.abortPrefetch || (() => {})
  ImageComponent.queryCache = comp.queryCache || (() => {})

  return ImageComponent
}
