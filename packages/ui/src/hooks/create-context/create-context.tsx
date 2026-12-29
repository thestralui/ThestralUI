// from radix
// https://github.com/radix-ui/primitives/blob/main/packages/react/context/src/createContext.tsx

import * as React from 'react'

export type ScopedProps<P, K extends string> = P & { [Key in `__scope${K}`]?: Scope }

function useContextValue<T extends object>(context: T): T {
  const [previous, setPrevious] = React.useState(context)
  const keys = Object.keys(context) as Array<keyof T>
  if (
    keys.length === Object.keys(previous).length &&
    keys.every(
      (key) => Object.hasOwn(previous, key) && Object.is(previous[key], context[key])
    )
  )
    return previous
  setPrevious(context)
  return context
}

export function createContext<ContextValueType extends object | null>(
  rootComponentName: string,
  defaultContext?: ContextValueType
): readonly [
  (props: ContextValueType & { children: React.ReactNode }) => React.JSX.Element,
  (consumerName: string) => Exclude<ContextValueType | undefined, undefined>,
] {
  const Context = React.createContext<ContextValueType | undefined>(defaultContext)

  function Provider(props: ContextValueType & { children: React.ReactNode }) {
    const { children, ...context } = props
    // Only re-memoize when prop values change

    const value = useContextValue(context) as ContextValueType
    return <Context.Provider value={value}>{children}</Context.Provider>
  }

  function useContext(consumerName: string): Exclude<typeof context, undefined> {
    const context = React.useContext(Context)
    if (context) return context as any
    if (defaultContext !== undefined) return defaultContext as any
    // if a defaultContext wasn't specified, it's a required context.
    throw new Error(`\`${consumerName}\` must be used within \`${rootComponentName}\``)
  }

  return [Provider, useContext] as const
}

/* -------------------------------------------------------------------------------------------------
 * createContextScope
 * -----------------------------------------------------------------------------------------------*/

type ScopeHook = (scope: Scope) => { [__scopeProp: string]: Scope }

export type Scope<C = any> = { [scopeName: string]: React.Context<C>[] } | undefined

export interface CreateScope {
  scopeName: string
  (): ScopeHook
}

export function createContextScope(
  scopeName: string,
  createContextScopeDeps: CreateScope[] | undefined = undefined
): readonly [
  <ContextValueType extends object | null>(
    rootComponentName: string,
    defaultContext?: ContextValueType
  ) => readonly [
    (
      props: ContextValueType & {
        scope: Scope<ContextValueType>
        children: React.ReactNode
      }
    ) => import('react/jsx-runtime').JSX.Element,
    (
      consumerName: string,
      scope: Scope<ContextValueType | undefined>,
      options?: {
        warn?: boolean
        fallback?: Partial<ContextValueType>
      }
    ) => ContextValueType,
  ],
  CreateScope,
] {
  let defaultContexts: any[] = []

  /* -----------------------------------------------------------------------------------------------
   * createContext
   * ---------------------------------------------------------------------------------------------*/

  function createContext<ContextValueType extends object | null>(
    rootComponentName: string,
    defaultContext?: ContextValueType
  ) {
    const BaseContext = React.createContext<ContextValueType | undefined>(defaultContext)
    const index = defaultContexts.length
    defaultContexts = [...defaultContexts, defaultContext]

    function Provider(
      props: ContextValueType & {
        scope: Scope<ContextValueType>
        children: React.ReactNode
      }
    ) {
      const { scope, children, ...context } = props
      const Context = scope?.[scopeName]?.[index] || BaseContext
      // Only re-memoize when prop values change

      const value = useContextValue(context) as ContextValueType
      return <Context.Provider value={value}>{children}</Context.Provider>
    }

    function useContext(
      consumerName: string,
      scope: Scope<ContextValueType | undefined>,
      options?: {
        warn?: boolean
        fallback?: Partial<ContextValueType>
      }
    ) {
      const Context = scope?.[scopeName]?.[index] || BaseContext
      const context = React.useContext(Context)
      if (context) return context
      // if a defaultContext wasn't specified, it's a required context.
      if (defaultContext !== undefined) return defaultContext
      const missingContextMessage = `\`${consumerName}\` must be used within \`${rootComponentName}\``
      // fallback can be given per-hook as well
      if (options?.fallback) {
        if (process.env.NODE_ENV !== 'production' && options?.warn !== false) {
          console.warn(missingContextMessage)
        }
        return options.fallback as ContextValueType
      }
      throw new Error(missingContextMessage)
    }

    return [Provider, useContext] as const
  }

  /* -----------------------------------------------------------------------------------------------
   * createScope
   * ---------------------------------------------------------------------------------------------*/

  const createScope: CreateScope = () => {
    const scopeContexts = defaultContexts.map((defaultContext) => {
      return React.createContext(defaultContext)
    })
    return function useScope(scope: Scope) {
      const contexts = scope?.[scopeName] || scopeContexts
      return React.useMemo(
        () => ({ [`__scope${scopeName}`]: { ...scope, [scopeName]: contexts } }),
        [scope, contexts]
      )
    }
  }

  createScope.scopeName = scopeName

  return [
    createContext,
    createContextScopeDeps?.length
      ? composeContextScopes(createScope, ...createContextScopeDeps)
      : createScope,
  ] as const
}

/* -------------------------------------------------------------------------------------------------
 * composeContextScopes
 * -----------------------------------------------------------------------------------------------*/

function composeContextScopes(...scopes: CreateScope[]) {
  const baseScope = scopes[0]

  const createScope: CreateScope = () => {
    // Compose hooks once when the scope is created. Each returned hook has
    // a fixed call order, independent of the scopes supplied at render time.
    const useScopes = scopes.reduce<(scope: Scope) => Scope>(
      (usePreviousScopes, create) => {
        const useScope = create()
        const name = `__scope${create.scopeName}`
        return function useMergedScopes(overrides) {
          const previous = usePreviousScopes(overrides)
          const current = useScope(overrides)[name]
          return { ...previous, ...current }
        }
      },
      () => undefined
    )

    return function useComposedScopes(overrideScopes) {
      const nextScopes = useScopes(overrideScopes)
      return { [`__scope${baseScope.scopeName}`]: nextScopes }
    }
  }

  createScope.scopeName = baseScope.scopeName
  return createScope
}

/* -----------------------------------------------------------------------------------------------*/
