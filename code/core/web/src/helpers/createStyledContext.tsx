'use client'

import type { Context, ReactNode } from 'react'
import React from 'react'
import type { StyledContext, StyledContextOptions } from '../types'
import { isPlainObject } from './isObj'
import { mergeProps } from './mergeProps'

type EmptyDefault = Record<PropertyKey, never>
type EmptyDefaultOptions = string | { namespace?: string; keys?: never }
type StyledContextKey<Props> = Extract<keyof Props, string>

type OptionalStyledContextKeys<Props extends Record<string, any>> = {
  [Key in keyof Props]-?: {} extends Pick<Props, Key> ? Key : never
}[keyof Props]

type RequiredStyledContextKeys<Props extends Record<string, any>> = Exclude<
  keyof Props,
  OptionalStyledContextKeys<Props>
>

type FullDefaultValues<Props extends Record<string, any>> = {
  [Key in RequiredStyledContextKeys<Props>]: Props[Key]
} & {
  [Key in OptionalStyledContextKeys<Props>]: Props[Key] | undefined
}

type StyledContextFactory = {
  <
    VariantProps extends Record<string, any>,
    ConsumedKeys extends StyledContextKey<VariantProps>,
  >(
    defaultValues: VariantProps,
    namespaceOrOptions: StyledContextOptions<VariantProps, ConsumedKeys> & {
      keys: readonly ConsumedKeys[]
    }
  ): StyledContext<VariantProps, ConsumedKeys>;
  <VariantProps extends Record<string, any>>(
    defaultValues: EmptyDefault,
    namespaceOrOptions?: EmptyDefaultOptions
  ): StyledContext<VariantProps, never>;
  <VariantProps extends Record<string, any>>(
    defaultValues: VariantProps & FullDefaultValues<VariantProps>,
    namespaceOrOptions?: EmptyDefaultOptions
  ): StyledContext<VariantProps, StyledContextKey<VariantProps>>;
  <
    VariantProps extends Record<string, any>,
    ConsumedKeys extends StyledContextKey<VariantProps>,
  >(
    defaultValues: undefined,
    namespaceOrOptions: StyledContextOptions<VariantProps, ConsumedKeys> & {
      keys: readonly ConsumedKeys[]
    }
  ): StyledContext<VariantProps, ConsumedKeys>;
  <VariantProps extends Record<string, any> = Record<string, any>>(
    defaultValues?: undefined,
    namespaceOrOptions?: string
  ): StyledContext<VariantProps, never>
}

export const createStyledContext = (<VariantProps extends Record<string, any>>(
  defaultValues?: VariantProps,
  namespaceOrOptions:
    | string
    | StyledContextOptions<VariantProps, StyledContextKey<VariantProps>> = ''
): StyledContext<VariantProps, StyledContextKey<VariantProps>> => {
  'use no memo'

  const namespace =
    typeof namespaceOrOptions === 'string'
      ? namespaceOrOptions
      : namespaceOrOptions.namespace || ''
  const propKeys =
    (typeof namespaceOrOptions === 'object' && namespaceOrOptions.keys) ||
    (isPlainObject(defaultValues)
      ? (Object.keys(defaultValues) as StyledContextKey<VariantProps>[])
      : undefined)

  const OGContext = React.createContext<VariantProps | undefined>(defaultValues)
  const OGProvider = OGContext.Provider
  const Context = OGContext as any as StyledContext<
    VariantProps,
    StyledContextKey<VariantProps>
  >
  // Each provider owns its scope. Unmounted and abandoned trees release
  // their names along with the React context values.
  type Binding = { scope: string; value: VariantProps; parent: Binding | null }
  const Bindings = React.createContext<Binding | null>(null)

  const Provider = ({
    children,
    scope: scopeIn,
    __disableMergeDefaultValues,
    ...values
  }: VariantProps & { children?: ReactNode; scope: string }) => {
    const parent = React.useContext(Bindings)
    const scope = scopeIn || ''
    const [previous, setPrevious] = React.useState(values)
    const keys = Object.keys(values)
    const previousKeys = Object.keys(previous)
    if (
      keys.length !== previousKeys.length ||
      keys.some(
        (key, index) =>
          key !== previousKeys[index] || !Object.is(previous[key], values[key])
      )
    ) {
      setPrevious(values)
    }
    const next = React.useMemo(
      () =>
        __disableMergeDefaultValues || !defaultValues
          ? previous
          : mergeProps(defaultValues, previous),
      [previous, __disableMergeDefaultValues]
    )

    const binding = React.useMemo(
      () => ({ scope, value: next as VariantProps, parent }),
      [scope, next, parent]
    )
    return (
      <Bindings.Provider value={binding}>
        <OGProvider value={next as VariantProps}>{children}</OGProvider>
      </Bindings.Provider>
    )
  }

  const useStyledContext = (scopeIn = '') => {
    let binding = React.useContext(Bindings)
    if (scopeIn || !namespace) {
      while (binding && binding.scope !== scopeIn) binding = binding.parent
    }
    return (binding ? binding.value : defaultValues) as VariantProps
  }

  // @ts-expect-error we are overriding default provider
  Context.Provider = Provider
  Context.props = defaultValues
  Context.propKeys = propKeys
  Context.context = OGContext as Context<VariantProps>
  Context.useStyledContext = useStyledContext

  return Context
}) as StyledContextFactory
