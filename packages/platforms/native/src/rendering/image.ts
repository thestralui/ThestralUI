'use client'

import { createElement, useState, type ElementType } from 'react'

type ImageLoad = {
  currentTarget: unknown
  nativeEvent: { source: { width: number; height: number; uri?: string } }
}
type ImageHost = { fitImage?(tag: number): Promise<void> }
type Fit = (
  value: unknown,
  props: Record<string, unknown>
) => { size: number; origin: number } | undefined

export function fitNativeImage<Event extends ImageLoad>(
  props: Record<string, any>,
  androidMediaSize: Fit,
  readHost: () => ImageHost | undefined,
  findNodeHandle: (node: Event['currentTarget']) => number | null | undefined
) {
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
  const host = readHost()
  if (!host?.fitImage) return
  const onLoad = props.onLoad
  props.onLoad = (event: Event) => {
    const tag = findNodeHandle(event.currentTarget)
    // Unmounting can remove the view between receiving the event and running
    // the UI-thread command. The loader and caller still own their lifecycle.
    if (tag != null) void host.fitImage?.(tag).catch(() => {})
    onLoad?.(event)
  }
}

export function createIntrinsicImage(View: ElementType) {
  // React Native Android's "none" uses ScaleTypeStartInside, which still
  // shrinks an oversized bitmap. Let Yoga clip a full-size loader instead.
  return function IntrinsicImage({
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
        onLoad(event: ImageLoad) {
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
}
