/**
 * Copyright (c) Nicolas Gallagher.
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow
 */

import { Svg, Defs, Filter, FeFlood, FeComposite } from '../vector'
import { hostComponent } from '../host-component'
import * as React from 'react'
import { StyleSheet, TextAncestorContext, createBoxShadowValue } from '../dom'
import { ImageLoader, getAssetByID } from '../dom'

import { createElement } from '../createElement/index'
import { PixelRatio } from '../../environment/PixelRatio/index'
import { View } from '../View/index'
import type { ImageProps, ImageStyle, Source } from './types'
import type { LayoutEvent } from '../types'

export type { ImageProps }

const ERRORED = 'ERRORED'
const LOADED = 'LOADED'
const LOADING = 'LOADING'
const IDLE = 'IDLE'
type ImageState = typeof IDLE | typeof LOADING | typeof LOADED | typeof ERRORED
type RequestEvent = 'start' | 'load' | 'error'

// The web implementation calls onLoadStart and onLoadEnd without an event.
function notifyLoad(callback?: (event?: undefined) => void) {
  if (callback) callback()
}

function imageState(_state: ImageState, event: RequestEvent): ImageState {
  switch (event) {
    case 'start':
      return LOADING
    case 'load':
      return LOADED
    case 'error':
      return ERRORED
  }
}

const svgDataUriPattern = /^(data:image\/svg\+xml;utf8,)(.*)/

function createTintColorSVG(tintColor: ImageStyle['tintColor'], id: string) {
  return tintColor && id != null ? (
    <Svg
      style={{
        position: 'absolute',
        height: 0,
        visibility: 'hidden',
        width: 0,
      }}
    >
      <Defs>
        <Filter id={`tint-${id}`} suppressHydrationWarning={true}>
          <FeFlood floodColor={`${tintColor}`} key={tintColor} />
          <FeComposite in2="SourceAlpha" operator="atop" />
        </Filter>
      </Defs>
    </Svg>
  ) : null
}

function getFlatStyle(
  style: ImageProps['style'],
  blurRadius: number | undefined,
  filterId: string
) {
  const flatStyle = StyleSheet.flatten<ImageStyle>(style)
  const { filter, resizeMode, shadowOffset, tintColor } = flatStyle

  // Add CSS filters
  // React Native exposes these features as props and proprietary styles
  const filters: string[] = []

  if (filter) {
    filters.push(filter)
  }
  if (blurRadius) {
    filters.push(`blur(${blurRadius}px)`)
  }
  if (shadowOffset) {
    const { shadowColor, shadowOpacity, shadowRadius } = flatStyle
    const shadowString = createBoxShadowValue({
      shadowColor,
      shadowOffset,
      shadowOpacity: shadowOpacity === null ? 0 : shadowOpacity,
      shadowRadius,
    })
    if (shadowString) {
      filters.push(`drop-shadow(${shadowString})`)
    }
  }
  if (tintColor && filterId != null) {
    filters.push(`url(#tint-${filterId})`)
  }

  const cssFilter = filters.length ? filters.join(' ') : null

  // These styles are converted to CSS filters applied to the
  // element displaying the background image.
  delete flatStyle.blurRadius
  delete flatStyle.shadowColor
  delete flatStyle.shadowOpacity
  delete flatStyle.shadowOffset
  delete flatStyle.shadowRadius
  delete flatStyle.tintColor
  // These styles are not supported on View
  delete flatStyle.overlayColor
  delete flatStyle.resizeMode

  return [flatStyle, resizeMode, cssFilter, tintColor] as const
}

function resolveAssetDimensions(source?: Source) {
  if (typeof source === 'number') {
    const { height, width } = getAssetByID(source)
    return { height, width }
  } else if (source != null && !Array.isArray(source) && typeof source === 'object') {
    const { height, width } = source
    return { height, width }
  }
}

function resolveAssetUri(source?: Source & { uri?: string }): string | null {
  let uri: string | null = null
  if (typeof source === 'number') {
    // get the URI from the packager
    const asset = getAssetByID(source)
    let scale = asset.scales[0]
    if (asset.scales.length > 1) {
      const preferredScale = PixelRatio.get()
      // Get the scale which is closest to the preferred scale
      scale = asset.scales.reduce((prev, curr) =>
        Math.abs(curr - preferredScale) < Math.abs(prev - preferredScale) ? curr : prev
      )
    }
    const scaleSuffix = scale !== 1 ? `@${scale}x` : ''
    uri = asset
      ? `${asset.httpServerLocation}/${asset.name}${scaleSuffix}.${asset.type}`
      : ''
  } else if (typeof source === 'string') {
    uri = source
  } else if (source && typeof source.uri === 'string') {
    uri = source.uri
  }

  if (uri) {
    const match = uri.match(svgDataUriPattern)
    // inline SVG markup may contain characters (e.g., #, ") that need to be escaped
    if (match) {
      const [, prefix, svg] = match
      const encodedSvg = encodeURIComponent(svg)
      return `${prefix}${encodedSvg}`
    }
  }

  return uri
}

interface ImageStatics {
  getSize: (
    uri: string,
    success: (width: number, height: number) => void,
    failure: () => void
  ) => void
  prefetch: (uri: string) => Promise<void>
  queryCache: (uris: Array<string>) => Promise<{ [uri: string]: 'disk/memory' }>
}

const Image = hostComponent(
  React.forwardRef<typeof View, ImageProps>((props, ref) => {
    // A web label must reach both the background and the image's alternative text.
    const imageProps: ImageProps & Pick<React.AriaAttributes, 'aria-label'> = props
    const {
      'aria-label': label,
      accessibilityLabel = label,
      blurRadius,
      defaultSource,
      draggable,
      onError,
      onLayout,
      onLoad,
      onLoadEnd,
      onLoadStart,
      pointerEvents,
      source,
      style,
      ...rest
    } = imageProps

    if (process.env.NODE_ENV !== 'production') {
      if (props.children) {
        throw new Error(
          'The <Image> component cannot contain children. If you want to render content on top of the image, consider using the <ImageBackground> component or absolute positioning.'
        )
      }
    }

    const [state, dispatch] = React.useReducer(imageState, source, (initialSource) => {
      const uri = resolveAssetUri(initialSource)
      if (uri != null) {
        const isLoaded = ImageLoader.has(uri)
        if (isLoaded) {
          return LOADED
        }
      }
      return IDLE
    })

    const [layout, updateLayout] = React.useState<{ width: number; height: number }>()
    const hasTextAncestor = React.useContext(TextAncestorContext)
    const [imageNode, setImageNode] = React.useState<HTMLImageElement | null>(null)
    const filterId = React.useId()
    const requestRef = React.useRef<number | null>(null)
    const shouldDisplaySource =
      state === LOADED || (state === LOADING && defaultSource == null)
    const [flatStyle, _resizeMode, filter, tintColor] = getFlatStyle(
      {},
      blurRadius,
      filterId
    )

    const resizeMode = props.resizeMode || _resizeMode || 'cover'
    const selectedSource = shouldDisplaySource ? source : defaultSource
    const displayImageUri = resolveAssetUri(selectedSource)
    const imageSizeStyle = resolveAssetDimensions(selectedSource)
    const backgroundImage = displayImageUri ? `url("${displayImageUri}")` : null
    const backgroundSize = getBackgroundSize()

    // Accessibility image allows users to trigger the browser's image context menu
    const hiddenImage = displayImageUri
      ? createElement('img', {
          alt: accessibilityLabel || '',
          style: styles.accessibilityImage$raw,
          draggable: draggable || false,
          ref: setImageNode,
          src: displayImageUri,
        })
      : null

    function getBackgroundSize(): string | undefined {
      if (imageNode && layout && (resizeMode === 'center' || resizeMode === 'repeat')) {
        const { naturalHeight, naturalWidth } = imageNode
        const { height, width } = layout
        if (naturalHeight && naturalWidth && height && width) {
          const scaleFactor = Math.min(1, width / naturalWidth, height / naturalHeight)
          const x = Math.ceil(scaleFactor * naturalWidth)
          const y = Math.ceil(scaleFactor * naturalHeight)
          return `${x}px ${y}px`
        }
      }
    }

    function handleLayout(e: LayoutEvent) {
      if (resizeMode === 'center' || resizeMode === 'repeat' || onLayout) {
        const { layout } = e.nativeEvent
        if (onLayout) onLayout(e)
        updateLayout(layout)
      }
    }

    // Image loading
    const uri = resolveAssetUri(source)
    React.useEffect(() => {
      abortPendingRequest()

      if (uri != null) {
        dispatch('start')
        notifyLoad(onLoadStart)

        requestRef.current = ImageLoader.load(
          uri,
          function load(e: { nativeEvent: Event }) {
            dispatch('load')
            if (onLoad) {
              onLoad(e)
            }
            notifyLoad(onLoadEnd)
          },
          function error() {
            dispatch('error')
            if (onError) {
              onError({
                nativeEvent: {
                  error: `Failed to load resource ${uri} (404)`,
                },
              })
            }
            notifyLoad(onLoadEnd)
          }
        )
      }

      function abortPendingRequest() {
        if (requestRef.current != null) {
          ImageLoader.abort(requestRef.current)
          requestRef.current = null
        }
      }

      return abortPendingRequest
    }, [uri, requestRef, dispatch, onError, onLoad, onLoadEnd, onLoadStart])

    const imageLayer: React.ComponentProps<typeof View> &
      Pick<React.HTMLAttributes<HTMLDivElement>, 'suppressHydrationWarning'> = {
      style: [
        styles.image,
        resizeModeStyles[resizeMode],
        { backgroundImage, filter },
        backgroundSize != null && { backgroundSize },
      ],
      suppressHydrationWarning: true,
    }
    return (
      <View
        {...rest}
        aria-label={accessibilityLabel}
        onLayout={handleLayout}
        pointerEvents={pointerEvents}
        ref={ref as any}
        style={[
          style,
          styles.root,
          hasTextAncestor && styles.inline,
          imageSizeStyle,
          flatStyle,
        ]}
      >
        <View {...imageLayer} />
        {hiddenImage}
        {createTintColorSVG(tintColor, filterId)}
      </View>
    )
  }),
  {
    displayName: 'Image',
    ...({
      getSize(uri, success, failure) {
        ImageLoader.getSize(uri, success, failure)
      },
      prefetch(uri) {
        return ImageLoader.prefetch(uri)
      },
      queryCache(uris) {
        return ImageLoader.queryCache(uris)
      },
    } satisfies ImageStatics),
  }
)

const styles = StyleSheet.create({
  root: {
    flexBasis: 'auto',
    overflow: 'hidden',
    zIndex: 0,
  },
  inline: {
    display: 'inline-flex',
  },
  image: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    backgroundSize: 'cover',
    height: '100%',
    width: '100%',
    zIndex: -1,
  },
  accessibilityImage$raw: {
    ...StyleSheet.absoluteFillObject,
    height: '100%',
    opacity: 0,
    width: '100%',
    zIndex: -1,
  },
})

const resizeModeStyles = StyleSheet.create({
  center: {
    backgroundSize: 'auto',
  },
  contain: {
    backgroundSize: 'contain',
  },
  cover: {
    backgroundSize: 'cover',
  },
  none: {
    backgroundPosition: '0',
    backgroundSize: 'auto',
  },
  repeat: {
    backgroundPosition: '0',
    backgroundRepeat: 'repeat',
    backgroundSize: 'auto',
  },
  stretch: {
    backgroundSize: '100% 100%',
  },
})

export { Image }
export default Image
