import { jsx } from 'react/jsx-runtime'
import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
  type Ref,
} from 'react'

import { domEventProps } from './domEventProps.native'
import type {
  DOMImageProps,
  DOMTextInputProps,
  DOMTextProps,
  DOMViewProps,
} from './contract'
import { createComponent } from '../createComponent'
import { textStaticConfig } from '../textStaticConfig'
import { viewStaticConfig } from '../viewStaticConfig'
import { ComponentContext } from '../ComponentContext'
import { getConfig } from '../config'
import { NativeTextBinding } from '../motion/NativeTextBinding'
import {
  resolveTextMetrics,
  type NativeTextContext,
  type NativeTextMetrics,
} from '../typography/nativeTextMetrics'

export function createFrames(
  {
    renderDOMView,
    renderDOMText,
    renderDOMImage,
    renderDOMTextInput,
    createDOMRefCallback,
  }: {
    renderDOMView: (props: DOMViewProps) => React.ReactElement
    renderDOMText: (props: DOMTextProps) => React.ReactElement
    renderDOMImage: (props: DOMImageProps) => React.ReactElement
    renderDOMTextInput: (props: DOMTextInputProps) => React.ReactElement
    createDOMRefCallback: (
      ref: Ref<unknown>,
      tag: string,
      viewportScale: number
    ) => React.RefCallback<unknown>
  },
  useDimensions: () => { width: number },
  unitlessNumberProperties: ReadonlySet<string>
) {
  type DOMMetadata = {
    __inherit?: boolean
    __inheritedStyles?: Record<string, unknown>
    __tag?: string
    __styles?: ReadonlyArray<Record<string, unknown> | false | null | undefined>
    __textMetrics?: NativeTextMetrics
    ref?: Ref<unknown>
    children?: unknown
  }

  const viewportScaleContext = createContext({ scale: 1 })
  type InheritedTextStyle = {
    style: Record<string, unknown>
  }
  const emptyInheritedTextStyle: InheritedTextStyle = { style: {} }
  const inheritedTextStyleContext = createContext<InheritedTextStyle>(
    emptyInheritedTextStyle
  )
  const inheritableTextProperties = new Set([
    'color',
    'cursor',
    'fontFamily',
    'fontSize',
    'fontStyle',
    'fontVariant',
    'fontVariationSettings',
    'fontWeight',
    'letterSpacing',
    'lineHeight',
    'textAlign',
    'textDecorationColor',
    'textDecorationLine',
    'textDecorationStyle',
    'textIndent',
    'textShadowColor',
    'textShadowOffset',
    'textShadowRadius',
    'textTransform',
    'whiteSpace',
    'writingDirection',
  ])
  const runtimeInheritedPassthroughProperties = new Set(['textIndent', 'whiteSpace'])
  function DOMViewportProvider({
    children,
    viewportWidth,
  }: {
    children?: ReactNode
    viewportWidth: number
  }) {
    const { width } = useDimensions()
    const scale = viewportWidth > 0 ? width / viewportWidth : 1
    const value = useMemo(() => ({ scale }), [scale])
    return jsx(viewportScaleContext.Provider, { value, children })
  }

  function useViewportScale_DO_NOT_USE() {
    return useContext(viewportScaleContext)
  }

  function resolveDOMMetadata<T extends DOMMetadata>(props: T, viewportScale = 1): T {
    const { __inherit, __tag, ref, ...rest } = props
    if (!__tag && !__inherit) return props
    const next = rest as T
    if (__tag === 'br' && next.children === undefined) next.children = '\n'
    if (ref) {
      next.ref = __tag ? createDOMRefCallback(ref, __tag, viewportScale) : ref
    }
    return next
  }

  function hasInheritableStyle(style: unknown) {
    if (Array.isArray(style)) return style.some(hasInheritableStyle)
    if (!style || typeof style !== 'object') return false
    for (const property of inheritableTextProperties) {
      if (property in style) return true
    }
    return false
  }

  function resolveInheritedTextStyle(
    style: unknown,
    parent: InheritedTextStyle,
    context: NativeTextContext,
    authoredMetrics?: NativeTextMetrics
  ) {
    const values = (Array.isArray(style) ? style.flat(Infinity) : [style]).filter(
      Boolean
    ) as Record<string, unknown>[]
    const inherited = { ...parent.style }
    if (context.parentFontSize !== undefined) inherited.fontSize = context.parentFontSize
    let lineHeight: unknown
    let ownsFontSize = false
    for (const value of values) {
      for (const property of inheritableTextProperties) {
        if (!(property in value)) continue
        const next = value[property]
        if (next === 'inherit' || next === 'unset') {
          if (!(property in parent.style)) inherited[property] = undefined
          continue
        }
        if (property === 'lineHeight') {
          // primitive styles are already host lengths; only metadata carries a ratio.
          lineHeight = typeof next === 'number' ? `${next}px` : next
        } else {
          if (property === 'fontSize') ownsFontSize = true
          inherited[property] =
            typeof next === 'string' && /^-?(?:\d+\.?\d*|\.\d+)px$/.test(next)
              ? Number(next.slice(0, -2))
              : next
        }
      }
    }
    if (authoredMetrics?.fontSize !== undefined && !authoredMetrics.inheritsFontSize) {
      inherited.fontSize = authoredMetrics.fontSize
      ownsFontSize = true
    }
    if (!ownsFontSize && context.animatedText) delete inherited.fontSize
    const metrics = resolveTextMetrics(
      inherited,
      authoredMetrics ? authoredMetrics.lineHeight : lineHeight,
      context
    )
    return { style: inherited, metrics }
  }

  function DOMViewWithInheritedStyle({
    props,
    style,
  }: {
    props: DOMViewProps
    style: unknown
  }) {
    const parent = useContext(inheritedTextStyleContext)
    const context = useContext(ComponentContext)
    const value = resolveInheritedTextStyle(style, parent, context, props.__textMetrics)
    return jsx(ComponentContext.Provider, {
      ...context,
      parentFontSize: value.metrics.fontSize,
      parentLineHeight: value.metrics.lineHeight,
      animatedText: value.metrics.inheritsFontSize ? context.animatedText : null,
      children: jsx(inheritedTextStyleContext.Provider, {
        value,
        children: renderDOMView(props),
      }),
    })
  }

  function resolvedDOMView(props: DOMViewProps) {
    if (
      !props.__textMetrics &&
      !hasInheritableStyle(props.style) &&
      !hasInheritableStyle(props.__inheritedStyles)
    ) {
      return renderDOMView(props)
    }
    return jsx(DOMViewWithInheritedStyle, {
      props,
      style: [props.style, props.__inheritedStyles],
    })
  }

  function DOMTextWithInheritedStyle({ props }: { props: DOMTextProps }) {
    const parent = useContext(inheritedTextStyleContext)
    const context = useContext(ComponentContext)
    const value = resolveInheritedTextStyle(
      [props.style, props.__inheritedStyles],
      parent,
      context,
      props.__textMetrics
    )
    const resolved = {
      ...props,
      style: [props.style, value.style],
    } as DOMTextProps
    let content = renderDOMText(resolved)
    const driver =
      context.animatedText && (context.animationDriver ?? getConfig().animations)
    if (
      value.metrics.inheritsFontSize &&
      context.animatedText &&
      driver?.useTextMetrics
    ) {
      content = jsx(NativeTextBinding, {
        element: content,
        useTextMetrics: driver.useTextMetrics,
        inheritedText: context.animatedText,
        lineHeight: value.metrics.lineHeight,
      })
    }
    return jsx(ComponentContext.Provider, {
      ...context,
      inText: true,
      parentFontSize: value.metrics.fontSize,
      parentLineHeight: value.metrics.lineHeight,
      animatedText: value.metrics.inheritsFontSize ? context.animatedText : null,
      children: jsx(inheritedTextStyleContext.Provider, {
        value,
        children: content,
      }),
    })
  }

  function resolvedDOMText(props: DOMTextProps) {
    return props.__inherit || props.__textMetrics
      ? jsx(DOMTextWithInheritedStyle, { props: resolveDOMMetadata(props) })
      : renderDOMText(resolveDOMMetadata(props))
  }

  function DOMTextInputWithInheritedStyle({ props }: { props: DOMTextInputProps }) {
    const parent = useContext(inheritedTextStyleContext)
    const context = useContext(ComponentContext)
    const inherited = resolveInheritedTextStyle(
      [props.style, props.__inheritedStyles],
      parent,
      context,
      props.__textMetrics
    )
    const resolved = {
      ...props,
      style: [props.style, inherited.style],
    } as DOMTextInputProps
    const driver =
      context.animatedText && (context.animationDriver ?? getConfig().animations)
    if (
      inherited.metrics.inheritsFontSize &&
      context.animatedText &&
      driver?.useTextMetrics
    ) {
      return jsx(NativeTextBinding, {
        element: renderDOMTextInput(resolved),
        useTextMetrics: driver.useTextMetrics,
        inheritedText: context.animatedText,
        lineHeight: inherited.metrics.lineHeight,
        isInput: true,
      })
    }
    return renderDOMTextInput(resolved)
  }

  function resolvedDOMTextInput(props: DOMTextInputProps) {
    return props.__inherit || props.__textMetrics
      ? jsx(DOMTextInputWithInheritedStyle, { props: resolveDOMMetadata(props) })
      : renderDOMTextInput(resolveDOMMetadata(props))
  }

  function useViewportRef<T extends DOMMetadata>(
    render: (props: T) => ReturnType<typeof jsx>,
    props: T
  ) {
    const { scale } = useViewportScale_DO_NOT_USE()
    return render(resolveDOMMetadata(props, scale))
  }

  function mergeRuntimeStyles(
    styles: DOMMetadata['__styles']
  ): Record<string, unknown> | null {
    if (!styles) return null
    let merged: Record<string, unknown> | null = null
    for (const style of styles) {
      if (!style) continue
      merged ||= {}
      for (const property in style) {
        const value = style[property]
        if (property === 'lineHeight' || unitlessNumberProperties.has(property)) {
          merged[property] = value
        } else if (typeof value === 'number' && Number.isFinite(value)) {
          merged[property] = `${value}px`
        } else if (typeof value === 'string') {
          merged[property] = value.replace(
            /(^|\s)((?:@?[A-Za-z][A-Za-z0-9-]*(?:\/[A-Za-z0-9_-]+)?:)*)(-?(?:\d+\.?\d*|\.\d+))(?=\s|$)/g,
            '$1$2$3px'
          )
        } else {
          merged[property] = value
        }
      }
    }
    return merged
  }

  /**
   * The native DOM primitives the compiler injects, one per native backing in
   * `NATIVE_BACKING`.
   *
   * Read `contract.ts` first: by the time one of these renders, the compiler has
   * already resolved the tag, the styles, the display emulation and every prop
   * name. What is left is adapting an event payload, which cannot happen before
   * the event exists.
   *
   * Three properties hold for every primitive here, and the tests assert all
   * three because they are the difference between this and a per-element cost
   * that shows up in a list of a thousand rows:
   *
   * 1. No hooks on the ref-free common path. The tests call that path as plain
   *    functions. A compiler-tagged ref renders a small component that reads the
   *    viewport scale required by the DOM geometry contract.
   * 2. Static elements do no display or text-ancestor context work. The compiler
   *    resolves display emulation ahead of time. Only compiler-marked text and
   *    dynamic style() programs enter the inherited-style/runtime context paths.
   * 3. Nothing is allocated for a prop that was not passed. An element with no
   *    handlers forwards the props object it was given, with no copy.
   */

  function DOMView(props: DOMViewProps) {
    if (props.__tag && props.ref) return jsx(DOMViewWithViewportRef, props)
    return resolvedDOMView(resolveDOMMetadata(props))
  }

  function DOMViewWithViewportRef(props: DOMViewProps) {
    return useViewportRef(resolvedDOMView, props)
  }

  function DOMText(props: DOMTextProps) {
    if (props.__tag && props.ref) return jsx(DOMTextWithViewportRef, props)
    return resolvedDOMText(props)
  }

  function DOMTextWithViewportRef(props: DOMTextProps) {
    return useViewportRef(resolvedDOMText, props)
  }

  function DOMImage(props: DOMImageProps) {
    if (props.__tag && props.ref) return jsx(DOMImageWithViewportRef, props)
    return renderDOMImage(resolveDOMMetadata(props))
  }

  function DOMImageWithViewportRef(props: DOMImageProps) {
    return useViewportRef(renderDOMImage, props)
  }

  function DOMTextInput(props: DOMTextInputProps) {
    if (props.__tag && props.ref) return jsx(DOMTextInputWithViewportRef, props)
    return resolvedDOMTextInput(props)
  }

  function DOMTextInputWithViewportRef(props: DOMTextInputProps) {
    return useViewportRef(resolvedDOMTextInput, props)
  }

  const DOMRuntimeViewFrame = createComponent({
    isDOM: true,
    ...viewStaticConfig,
    validStyles: { ...viewStaticConfig.validStyles, ...textStaticConfig.validStyles },
    neverSkipProps: domEventProps,
    Component: DOMView as any,
    neverFlatten: true,
    displayName: 'DOMRuntimeView',
  })
  const DOMRuntimeTextFrame = createComponent({
    isDOM: true,
    ...textStaticConfig,
    neverSkipProps: domEventProps,
    Component: DOMText as any,
    neverFlatten: true,
    displayName: 'DOMRuntimeText',
  })
  const DOMRuntimeImageFrame = createComponent({
    isDOM: true,
    ...viewStaticConfig,
    validStyles: { ...viewStaticConfig.validStyles, ...textStaticConfig.validStyles },
    neverSkipProps: domEventProps,
    Component: DOMImage as any,
    neverFlatten: true,
    displayName: 'DOMRuntimeImage',
  })
  const DOMRuntimeTextInputFrame = createComponent({
    isDOM: true,
    ...textStaticConfig,
    neverSkipProps: domEventProps,
    Component: DOMTextInput as any,
    neverFlatten: true,
    displayName: 'DOMRuntimeTextInput',
  })

  function runtimeProps<T extends DOMMetadata>(props: T) {
    const { __styles, ...rest } = props
    const styles = mergeRuntimeStyles(__styles)
    if (!styles) return rest
    const inheritedStyles = Object.fromEntries(
      Object.entries(styles).filter(([property]) =>
        runtimeInheritedPassthroughProperties.has(property)
      )
    )
    return {
      ...rest,
      ...styles,
      ...(Object.keys(inheritedStyles).length && { __inheritedStyles: inheritedStyles }),
    }
  }

  function useRuntimeProps<T extends DOMMetadata>(props: T) {
    const [interaction, setInteraction] = useState({
      active: false,
      focus: false,
      hover: false,
    })
    const resolved = runtimeProps(props) as Record<string, any>
    const handler =
      (name: string, state: keyof typeof interaction, value: boolean) =>
      (event: unknown) => {
        setInteraction((previous) =>
          previous[state] === value ? previous : { ...previous, [state]: value }
        )
        resolved[name]?.(event)
      }
    return {
      ...resolved,
      forceStyle:
        resolved.forceStyle ||
        (interaction.active
          ? 'press'
          : interaction.focus
            ? 'focus'
            : interaction.hover
              ? 'hover'
              : undefined),
      onBlur: handler('onBlur', 'focus', false),
      onFocus: handler('onFocus', 'focus', true),
      onMouseEnter: handler('onMouseEnter', 'hover', true),
      onMouseLeave: handler('onMouseLeave', 'hover', false),
      onPointerCancel: handler('onPointerCancel', 'active', false),
      onPointerDown: handler('onPointerDown', 'active', true),
      onPointerEnter: handler('onPointerEnter', 'hover', true),
      onPointerLeave: handler('onPointerLeave', 'hover', false),
      onPointerUp: handler('onPointerUp', 'active', false),
      onPressIn: handler('onPressIn', 'active', true),
      onPressOut: handler('onPressOut', 'active', false),
    }
  }

  /** Dynamic-context variants injected only for style() programs that need runtime state. */
  function DOMRuntimeView(props: DOMViewProps) {
    return jsx(DOMRuntimeViewFrame, useRuntimeProps(props))
  }

  function DOMRuntimeText(props: DOMTextProps) {
    return jsx(DOMRuntimeTextFrame, useRuntimeProps(props))
  }

  function DOMRuntimeImage(props: DOMImageProps) {
    return jsx(DOMRuntimeImageFrame, useRuntimeProps(props))
  }

  function DOMRuntimeTextInput(props: DOMTextInputProps) {
    return jsx(DOMRuntimeTextInputFrame, useRuntimeProps(props))
  }

  return {
    DOMViewportProvider,
    useViewportScale_DO_NOT_USE,
    DOMView,
    DOMText,
    DOMImage,
    DOMTextInput,
    DOMRuntimeView,
    DOMRuntimeText,
    DOMRuntimeImage,
    DOMRuntimeTextInput,
  }
}
