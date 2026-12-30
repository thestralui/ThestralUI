import { createStyledHOC } from '../../../styling/createStyledHOC'
import { html } from '../../../styling/html/html'
import { View } from '../../../styling/View'
import { styled } from '../../../styling/styled'
import { useLayoutEffect, useRef } from 'react'
import { getSetting } from '../../../styling/config'
import { createImageRequests } from '../../../runtime/ports/image-requests'
import type { ImageProps, ImageType } from './image.types'

const StyledImage = styled(View, {
  displayName: 'Image',
  render: 'img',
})

export const Image = createBrowserImage()
function createBrowserImage() {
  let requests: ReturnType<typeof createImageRequests> | undefined
  function operations() {
    return (requests ??= createImageRequests(() => getSetting('loadImageWithHeaders')))
  }
  return Object.assign(
    createStyledHOC(
      StyledImage,
      (inProps: ImageProps, ref) => {
        const {
          onLoadStart,
          onLoadEnd,
          onError,
          onLoad,
          src,
          source,
          resizeMode,
          children,
          ...rest
        } = inProps
        if (resizeMode && rest.objectFit == null) {
          rest.objectFit =
            resizeMode === 'stretch'
              ? 'fill'
              : resizeMode === 'center'
                ? 'scale-down'
                : resizeMode === 'repeat'
                  ? 'none'
                  : resizeMode
        }
        const legacy = Array.isArray(source) ? source[0] : source
        const uri = src ?? (legacy && typeof legacy === 'object' ? legacy.uri : undefined)
        const url = typeof uri === 'string' && uri ? uri : undefined
        const started = useRef<string | undefined>(undefined)
        useLayoutEffect(() => {
          if (started.current === url) return
          started.current = url
          if (url) onLoadStart?.()
        }, [url, onLoadStart])
        if (rest.hidden) rest.display = 'none'
        const request = {
          src: url,
          onLoad: onLoadEnd
            ? (event: React.SyntheticEvent<HTMLImageElement>) => {
                try {
                  onLoad?.(event)
                } finally {
                  onLoadEnd()
                }
              }
            : onLoad,
          onError: onLoadEnd
            ? (event: React.SyntheticEvent<HTMLImageElement>) => {
                try {
                  onError?.(event)
                } finally {
                  onLoadEnd()
                }
              }
            : onError,
        }
        // Do not forward native image options to the DOM.
        delete rest.blurRadius
        delete rest.capInsets
        delete rest.defaultSource
        delete rest.fadeDuration
        delete rest.loadingIndicatorSource
        delete rest.onPartialLoad
        delete rest.progressiveRenderingEnabled
        delete rest.resizeMethod
        delete rest.tintColor
        delete rest.resizeMultiplier
        delete rest.internal_analyticTag
        // Keep image events, alt text and the forwarded ref on the actual img.
        // Its intrinsic size establishes the containing block for the overlay.
        if (rest.asChild || (rest.render != null && rest.render !== 'img')) {
          return (
            <StyledImage ref={ref} {...rest} {...request}>
              {children}
            </StyledImage>
          )
        }
        const image = <StyledImage ref={ref} {...rest} {...request} />
        const overlay = children != null && typeof children !== 'boolean'
        const actionable =
          !rest.hidden && !rest.disabled && (rest.onPress || rest.onClick)
        if (!overlay && !actionable) return image
        // Replaced elements cannot paint the usual ::before hit area. Extend
        // the containing box instead, keeping the focus target on the image.
        const target = actionable
          ? {
              className: 't_image_target',
              onClick(event: React.MouseEvent<React.ComponentRef<'span'>>) {
                if (event.target === event.currentTarget)
                  event.currentTarget.querySelector('img')?.click()
              },
            }
          : undefined
        return (
          <html.span
            style={{ display: 'inline-grid', position: 'relative', isolation: 'isolate' }}
            {...target}
          >
            {image}
            {overlay && (
              <View position="absolute" inset={0} pointerEvents="box-none">
                {children}
              </View>
            )}
          </html.span>
        )
      },
      {
        staticConfig: {
          memo: true,
        },
      }
    ) as unknown as ImageType,
    {
      getSize: (...args: unknown[]) =>
        Reflect.apply(operations().getSize, undefined, args),
      getSizeWithHeaders: (...args: unknown[]) =>
        Reflect.apply(operations().getSizeWithHeaders, undefined, args),
      prefetch: (...args: unknown[]) =>
        Reflect.apply(operations().prefetch, undefined, args),
      prefetchWithMetadata: (...args: unknown[]) =>
        Reflect.apply(operations().prefetchWithMetadata, undefined, args),
      abortPrefetch: (...args: unknown[]) =>
        Reflect.apply(operations().abortPrefetch, undefined, args),
      queryCache: (...args: unknown[]) =>
        Reflect.apply(operations().queryCache, undefined, args),
    }
  ) as ImageType
}
