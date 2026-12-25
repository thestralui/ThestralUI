import { createStyledHOC, View, styled } from '@thestralui/web'
import type { ImageProps, ImageType } from './types'

const StyledImage = styled(View, {
  displayName: 'Image',
  render: 'img',
})

export const Image = createStyledHOC(
  StyledImage,
  (inProps: ImageProps, ref) => {
    const {
      // exclude native only props
      blurRadius,
      capInsets,
      defaultSource,
      fadeDuration,
      loadingIndicatorSource,
      onLoadEnd,
      onPartialLoad,
      progressiveRenderingEnabled,
      resizeMethod,
      tintColor,
      children,
      ...rest
    } = inProps
    delete rest.resizeMultiplier
    delete rest.internal_analyticTag
    // Keep image events, alt text and the forwarded ref on the actual img.
    // Its intrinsic size establishes the containing block for the overlay.
    if (rest.asChild || (rest.render != null && rest.render !== 'img')) {
      return (
        <StyledImage ref={ref} {...rest}>
          {children}
        </StyledImage>
      )
    }
    const image = <StyledImage ref={ref} {...rest} />
    if (children == null || typeof children === 'boolean') return image
    return (
      <View render="span" display="inline-grid" position="relative">
        {image}
        <View render="span" position="absolute" inset={0} pointerEvents="box-none">
          {children}
        </View>
      </View>
    )
  },
  {
    staticConfig: {
      memo: true,
    },
  }
) as unknown as ImageType

const func = (() => {}) as any

Image.getSize = func
Image.getSizeWithHeaders = func
Image.prefetch = func
Image.prefetchWithMetadata = func
Image.abortPrefetch = func
Image.queryCache = func
