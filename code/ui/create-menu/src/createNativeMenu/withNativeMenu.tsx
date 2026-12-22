import { usesNativeMenus } from '@thestralui/native'
import { guardDrawnControl, isWeb, nativeControlFailure } from '@thestralui/web'
import { createContext, useContext } from 'react'

const NativeDesign = createContext(false)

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
}): React.FC<CP & Partial<Omit<NP, keyof CP>>> {
  type Props = CP & Partial<Omit<NP, keyof CP>>

  if (process.env.THESTRALUI_TARGET === 'web' || isWeb) {
    return Component as React.FC<Props>
  }

  const name = scope === 'ContextMenuContext' ? 'ContextMenuRoot' : 'Menu'
  const Menu: React.FC<Props> = (props) => {
    const inherited = useContext(NativeDesign)
    const requested = (props as { native?: boolean }).native
    const native = isRoot ? (requested ?? usesNativeMenus()) : inherited
    if (native && !NativeComponent) {
      nativeControlFailure(
        name,
        'The native implementation of ' + Component.displayName + ' is missing.'
      )
      return null
    }
    if (
      !native &&
      !guardDrawnControl(name, 'same-style menu', requested ? 'native' : 'same-style')
    )
      return null
    const Entry = native ? NativeComponent : Component
    const content = <Entry {...(props as any)} />
    return isRoot ? (
      <NativeDesign.Provider value={native}>{content}</NativeDesign.Provider>
    ) : (
      content
    )
  }

  // displayName is required for Portal flattening (checks displayName.includes('Portal'))
  Menu.displayName = NativeComponent?.displayName || Component?.displayName

  return Menu
}
