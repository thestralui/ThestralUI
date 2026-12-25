type GetProps<T> = T extends React.ComponentType<infer P> ? P : never

export function withNativeMenu<
  C extends React.ComponentType<any>,
  N extends React.ComponentType<any>,
  CP = GetProps<C>,
  NP = GetProps<N>,
>({
  Component,
  NativeComponent,
  isRoot,
  scope,
}: {
  Component: C
  NativeComponent: N
  scope?: string
  isRoot?: boolean
}): React.FC<CP & Partial<Omit<NP, keyof CP>>>
// Web has no native branch. Use the original component, including its static properties.
export function withNativeMenu<C extends React.ComponentType<any>>({
  Component,
}: {
  Component: C
}): C {
  return Component
}
