import { getNativeCapabilities, isAndroid } from '@thestralui/constants'
import { androidMediaSize } from '@thestralui/web/internal-runtime'
import { createElement, useState } from 'react'
import { findNodeHandle, Image, type ImageLoadEvent } from 'react-native'
import { View } from '@thestralui/web'

// Keep custom image hosts in charge of their own sizing and loader events.
export function fitImage(component: unknown, props: Record<string, any>) {
  if (!isAndroid || !isNativeImage(component)) return

  const { style } = props
  const width = androidMediaSize(style.width, props)
  const height = androidMediaSize(style.height, props)
  if (width) {
    style.width = width.size
    if (
      style.left == null &&
      style.right == null &&
      props.left == null &&
      props.right == null &&
      props.l == null &&
      props.r == null
    )
      style.left = width.origin
  }
  if (height) {
    style.height = height.size
    if (
      style.top == null &&
      style.bottom == null &&
      props.top == null &&
      props.bottom == null &&
      props.t == null &&
      props.b == null
    )
      style.top = height.origin
  }

  if (props.resizeMode !== 'contain' && style.objectFit !== 'contain') return
  const host = getNativeCapabilities().modules.ThestralComponents
  if (!host?.fitImage) return
  const onLoad = props.onLoad
  props.onLoad = (event: ImageLoadEvent) => {
    const tag = findNodeHandle(event.currentTarget)
    // Unmounting can remove the view between receiving the event and running
    // the UI-thread command. The loader and caller still own their lifecycle.
    if (tag != null) void host.fitImage(tag).catch(() => {})
    onLoad?.(event)
  }
}

export function isNativeImage(component: unknown) {
  return component === Image
}

// React Native Android's "none" uses ScaleTypeStartInside, which still
// shrinks an oversized bitmap. Let Yoga clip a full-size loader instead.
export function IntrinsicImage({
  imageHost,
  style,
  source,
  onLoad,
  ...props
}: Record<string, any>) {
  const [size, setSize] = useState<{ width: number; height: number }>()
  const { tintColor, ...frame } = style
  delete frame.resizeMode
  return createElement(
    View,
    {
      style: {
        ...frame,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
      },
    },
    createElement(imageHost, {
      ...props,
      source,
      resizeMethod: props.resizeMethod ?? 'scale',
      resizeMode: 'none',
      style: { tintColor, flexShrink: 0, width: '100%', height: '100%', ...size },
      onLoad(event: ImageLoadEvent) {
        const { width, height, uri } = event.nativeEvent.source
        const asset = Array.isArray(source)
          ? source.find((item) => item.uri === uri)
          : source
        const scale = asset?.scale || 1
        if (width > 0 && height > 0)
          setSize({ width: width / scale, height: height / scale })
        onLoad?.(event)
      },
    })
  )
}
