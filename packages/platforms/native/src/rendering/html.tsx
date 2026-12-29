import { jsx } from 'react/jsx-runtime'
import type { ElementType, Ref } from 'react'
import {
  clickFromPress,
  errorFromImage,
  keyFromKeyPress,
  loadFromImage,
  textEntryChange,
} from './html-events'

type HostProps = Record<string, unknown> & { __textMetrics?: unknown }
type DOMViewProps = HostProps & { onClick?: Parameters<typeof clickFromPress>[0] }
type DOMTextProps = DOMViewProps
type DOMImageProps = DOMViewProps & {
  onLoad?: Parameters<typeof loadFromImage>[0]
  onError?: Parameters<typeof errorFromImage>[0]
}
type DOMTextInputProps = HostProps & {
  onChange?: Parameters<typeof textEntryChange>[0]
  onInput?: Parameters<typeof textEntryChange>[1]
  onKeyDown?: Parameters<typeof keyFromKeyPress>[0]
}
type NativeHosts = Record<
  'Text' | 'TextInput' | 'View' | 'Image' | 'Pressable',
  ElementType
>
type RectConstructor = new (x: number, y: number, width: number, height: number) => object

export function createHTMLHosts(
  native: NativeHosts,
  readRect: () => RectConstructor | undefined
) {
  const refCallbacks = new WeakMap<
    object,
    Map<string, (instance: object | null) => void | (() => void)>
  >()
  const refFacades = new WeakMap<object, Map<string, object>>()

  const lengthProperties = [
    'clientHeight',
    'clientLeft',
    'clientTop',
    'clientWidth',
    'offsetHeight',
    'offsetLeft',
    'offsetTop',
    'offsetWidth',
    'scrollHeight',
    'scrollLeft',
    'scrollTop',
    'scrollWidth',
  ] as const

  function assignRef(ref: Ref<unknown>, value: unknown) {
    if (typeof ref === 'function') return ref(value)
    else if (ref) (ref as { current: unknown }).current = value
  }

  function scaledRect(rect: Record<string, any>, scale: number) {
    const value = (name: string) =>
      typeof rect[name] === 'number' ? rect[name] / scale : rect[name]
    const DOMRectConstructor = readRect()
    if (DOMRectConstructor) {
      return new DOMRectConstructor(
        value('x'),
        value('y'),
        value('width'),
        value('height')
      )
    }
    return {
      ...rect,
      x: value('x'),
      y: value('y'),
      width: value('width'),
      height: value('height'),
      top: value('top'),
      right: value('right'),
      bottom: value('bottom'),
      left: value('left'),
    }
  }

  function facadeFor(instance: object, tag: string, viewportScale: number) {
    let byTag = refFacades.get(instance)
    if (!byTag) {
      byTag = new Map()
      refFacades.set(instance, byTag)
    }
    const cacheKey = `${tag}:${viewportScale}`
    const existing = byTag.get(cacheKey)
    if (existing) return existing
    const facade = Object.create(instance)
    for (const name of [
      'blur',
      'focus',
      'measure',
      'measureInWindow',
      'measureLayout',
      'setNativeProps',
      'getRootNode',
    ]) {
      const method = (instance as Record<string, unknown>)[name]
      if (typeof method === 'function') {
        Object.defineProperty(facade, name, {
          configurable: true,
          value: method.bind(instance),
        })
      }
    }
    Object.defineProperties(facade, {
      nodeName: { enumerable: true, value: tag.toUpperCase() },
      tagName: { enumerable: true, value: tag.toUpperCase() },
    })
    const host = instance as Record<string, any>
    if (typeof host.getBoundingClientRect === 'function') {
      Object.defineProperty(facade, 'getBoundingClientRect', {
        configurable: true,
        value:
          viewportScale === 1
            ? host.getBoundingClientRect.bind(instance)
            : () => scaledRect(host.getBoundingClientRect.call(instance), viewportScale),
      })
    }
    if (viewportScale !== 1) {
      for (const property of lengthProperties) {
        if (property in host) {
          Object.defineProperty(facade, property, {
            configurable: true,
            get: () =>
              typeof host[property] === 'number'
                ? host[property] / viewportScale
                : host[property],
          })
        }
      }
    }
    if (tag === 'img') {
      Object.defineProperty(facade, 'complete', {
        configurable: true,
        enumerable: true,
        get: () => host.complete ?? false,
      })
    }
    if (tag === 'input' || tag === 'textarea') {
      let selectionStart = 0
      let selectionEnd = 0
      Object.defineProperties(facade, {
        selectionStart: {
          enumerable: true,
          get: () => selectionStart,
        },
        selectionEnd: {
          enumerable: true,
          get: () => selectionEnd,
        },
        ...(typeof host.setSelectionRange !== 'function'
          ? {
              setSelectionRange: {
                configurable: true,
                enumerable: true,
                value(start: number, end = start) {
                  selectionStart = start
                  selectionEnd = end
                  if (typeof host.setSelection === 'function') {
                    host.setSelection.call(instance, start, end)
                  } else {
                    host.setNativeProps?.({ selection: { start, end } })
                  }
                },
              },
            }
          : {}),
      })
    }
    byTag.set(cacheKey, facade)
    return facade
  }

  /** @internal Executable ref-contract seam; not exported from the package entry. */
  function createDOMRefCallback(ref: Ref<unknown>, tag: string, viewportScale: number) {
    const identity = ref as object
    let byTag = refCallbacks.get(identity)
    if (!byTag) {
      byTag = new Map()
      refCallbacks.set(identity, byTag)
    }
    const cacheKey = `${tag}:${viewportScale}`
    let callback = byTag.get(cacheKey)
    if (!callback) {
      let release: (() => void) | undefined
      callback = (instance) => {
        if (!instance) {
          if (release) return release()
          return assignRef(ref, null)
        }
        release?.()
        const cleanup = assignRef(ref, facadeFor(instance, tag, viewportScale))
        const currentRelease = () => {
          if (release !== currentRelease) return
          release = undefined
          if (typeof cleanup === 'function') cleanup()
          else assignRef(ref, null)
        }
        release = currentRelease
        return currentRelease
      }
      byTag.set(cacheKey, callback)
    }
    return callback
  }

  function hasPressHandler(props: Record<string, any>) {
    return (
      props.onPress !== undefined ||
      props.onPressIn !== undefined ||
      props.onPressOut !== undefined ||
      props.onLongPress !== undefined
    )
  }

  function renderDOMView(resolved: DOMViewProps) {
    if (
      resolved.onClick === undefined &&
      !('__inheritedStyles' in resolved) &&
      !('__textMetrics' in resolved)
    ) {
      return jsx(hasPressHandler(resolved) ? native.Pressable : native.View, resolved)
    }
    const { onClick, ...hostProps } = resolved
    Reflect.deleteProperty(hostProps, '__inheritedStyles')
    delete hostProps.__textMetrics
    if (onClick === undefined) {
      return jsx(hasPressHandler(hostProps) ? native.Pressable : native.View, hostProps)
    }
    // react native's View has no press handling, so a clickable one is a Pressable
    const clickHandler = clickFromPress(onClick)
    const existingOnPress = (hostProps as Record<string, unknown>).onPress as
      | ((event: any) => void)
      | undefined
    ;(hostProps as Record<string, unknown>).onPress = existingOnPress
      ? (event: any) => {
          existingOnPress(event)
          clickHandler(event)
        }
      : clickHandler
    return jsx(native.Pressable, hostProps)
  }

  function renderDOMText(resolved: DOMTextProps) {
    if (
      resolved.onClick === undefined &&
      !('__inheritedStyles' in resolved) &&
      !('__textMetrics' in resolved)
    ) {
      return jsx(native.Text, resolved)
    }
    const { onClick, ...hostProps } = resolved
    Reflect.deleteProperty(hostProps, '__inheritedStyles')
    delete hostProps.__textMetrics
    if (onClick === undefined)
      return jsx(native.Text, hostProps)
      // react native's Text presses on its own, so this stays one element
    ;(hostProps as Record<string, unknown>).onPress = clickFromPress(onClick)
    return jsx(native.Text, hostProps)
  }

  function renderDOMImage(resolved: DOMImageProps) {
    if (
      resolved.onClick === undefined &&
      resolved.onLoad === undefined &&
      resolved.onError === undefined &&
      !('__inheritedStyles' in resolved) &&
      !('__textMetrics' in resolved)
    ) {
      return jsx(native.Image, resolved)
    }
    const { onClick, onLoad, onError, ...hostProps } = resolved
    Reflect.deleteProperty(hostProps, '__inheritedStyles')
    delete hostProps.__textMetrics
    if (onClick === undefined && onLoad === undefined && onError === undefined) {
      return jsx(native.Image, hostProps)
    }
    const next = hostProps as Record<string, unknown>
    if (onClick) next.onPress = clickFromPress(onClick)
    if (onLoad) next.onLoad = loadFromImage(onLoad)
    if (onError) next.onError = errorFromImage(onError)
    return jsx(native.Image, next)
  }

  function renderDOMTextInput(resolved: DOMTextInputProps) {
    if (
      resolved.onChange === undefined &&
      resolved.onInput === undefined &&
      resolved.onKeyDown === undefined &&
      !('__inheritedStyles' in resolved) &&
      !('__textMetrics' in resolved)
    ) {
      return jsx(native.TextInput, resolved)
    }
    const { onChange, onInput, onKeyDown, ...hostProps } = resolved
    Reflect.deleteProperty(hostProps, '__inheritedStyles')
    delete hostProps.__textMetrics
    if (onChange === undefined && onInput === undefined && onKeyDown === undefined) {
      return jsx(native.TextInput, hostProps)
    }
    const next = hostProps as Record<string, unknown>
    // both dom change events come from the one react native onChange
    const change = textEntryChange(onChange, onInput)
    if (change) next.onChange = change
    if (onKeyDown) next.onKeyPress = keyFromKeyPress(onKeyDown)
    return jsx(native.TextInput, next)
  }

  return {
    createDOMRefCallback,
    renderDOMView,
    renderDOMText,
    renderDOMImage,
    renderDOMTextInput,
  }
}
