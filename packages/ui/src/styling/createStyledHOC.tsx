'use client'

import React, { type ReactNode, type Ref as ReactRef } from 'react'
import { componentDisplayName } from '../runtime/componentDisplayName'
import { Theme } from './theme/Theme'
import type {
  GetFinalProps,
  StaticConfig,
  StyledHOCMergedProps,
  StyledHOCOptions,
  ThestralUIComponent,
  TamaDefer,
} from './types/types'

export function createStyledHOC<
  Props,
  Ref,
  NonStyledProps,
  BaseStyles extends object,
  VariantProps,
  ParentStaticProperties,
  CustomProps extends object = {},
>(
  // infer from the stored tuple instead of comparing the expanded call signature.
  // intersecting hundreds of conditional style props can exceed the union limit.
  component: {
    __tama: [Props, Ref, NonStyledProps, BaseStyles, VariantProps, ParentStaticProperties]
    staticConfig: StaticConfig
  },
  render: (
    props: Omit<
      NoInfer<
        Props extends TamaDefer
          ? GetFinalProps<NonStyledProps, BaseStyles, VariantProps>
          : Props
      >,
      keyof CustomProps
    > &
      CustomProps,
    // always a ref value (null when the caller passed none), so a render
    // callback may declare a required `Ref<ThestralUIElement>` parameter
    ref: ReactRef<NoInfer<Ref>> | null
  ) => ReactNode,
  options?: StyledHOCOptions
): ThestralUIComponent<
  // keep deferred parents deferred even when the receiver adds custom props.
  // their declared owners live in the tuple until a caller needs the props.
  Props extends TamaDefer
    ? string extends keyof NonStyledProps
      ? StyledHOCMergedProps<
          GetFinalProps<NonStyledProps, BaseStyles, VariantProps>,
          CustomProps
        >
      : TamaDefer
    : StyledHOCMergedProps<Props, CustomProps>,
  Ref,
  StyledHOCMergedProps<NonStyledProps, CustomProps>,
  BaseStyles,
  keyof CustomProps extends never ? VariantProps : Omit<VariantProps, keyof CustomProps>,
  ParentStaticProperties
> {
  const staticConfig = component.staticConfig

  const extendedConfig: StaticConfig = {
    ...staticConfig,
    ...options?.staticConfig,
    neverFlatten: true,
    isHOC: true,
    isStyledHOC: false,
  }

  let out: any = function StyledHOCComponent(props: any) {
    'use no memo'

    if (options?.disableTheme) {
      const { ref = null, ...rest } = props
      return render(rest, ref)
    }

    const { ref = null, theme, ...themedRest } = props
    const name = 'theme' in props ? theme : extendedConfig.defaultProps?.theme
    themedRest['data-disable-theme'] = true
    let element = render(themedRest, ref)
    // A single styled frame can own both names without an intermediate Theme.
    if (
      !staticConfig.isHOC &&
      React.isValidElement(element) &&
      element.type === (component as any)
    ) {
      if (name) {
        element = React.cloneElement(element, { _outerTheme: name } as any)
      }
    } else {
      element = (
        <Theme disable-child-theme name={name} debug={props.debug}>
          {element}
        </Theme>
      )
    }
    const context = extendedConfig.context
    if (!context) return element

    const values = { ...React.use(context) }
    if ('theme' in props || name || 'debug' in props) {
      for (const key in context.props) {
        if (props[key] !== undefined) values[key] = props[key]
      }
    }
    return <context.Provider {...values}>{element}</context.Provider>
  }

  if (extendedConfig.memo || process.env.THESTRALUI_MEMOIZE_STYLED_HOC) {
    out = React.memo(out)
  }

  const displayName = options?.displayName || (component as any)[componentDisplayName]
  if (displayName) {
    out.displayName = displayName
    out[componentDisplayName] = displayName
  }

  out.staticConfig = extendedConfig
  return out
}
