// re-exports all of @thestralui/web just adds hooks
export { createRefComponent, type RefProp } from '@thestralui/compose-refs'
export * from '@thestralui/web'
export { getPressLabelProps } from './getPressLabelProps'
export { MessageProvider, useMessages, type MessageCatalog } from './MessageProvider'

import type {
  StackNonStyleProps,
  StackStyleBase,
  TamaDefer,
  ThestralUIComponent,
  ThestralUIElement,
  ThestralUITextElement,
  TextNonStyleProps,
  TextProps,
  TextStylePropsBase,
} from '@thestralui/web'
import { Text as WebText, View as WebView } from '@thestralui/web'
import type { FocusEvent } from 'react'
import type { RNTextProps, RNViewProps } from './reactNativeTypes'

// helpful for usage outside of thestralui
export {
  LayoutMeasurementController,
  registerLayoutNode,
  type LayoutEvent,
} from '@thestralui/use-element-layout'

// adds extra types to View/Stack/Text:

type RNExclusiveViewProps = Omit<RNViewProps, keyof StackNonStyleProps>
export interface RNThestralUIViewNonStyleProps
  extends StackNonStyleProps, RNExclusiveViewProps {}

// Overlay content forwards focus captures to the host on each platform.
// Accept explicitly typed callbacks for either host without changing View.
type FrameFocusEvent<K extends 'onBlurCapture' | 'onFocusCapture'> =
  | FocusEvent<HTMLElement>
  | Parameters<NonNullable<StackNonStyleProps[K]>>[0]

export interface FrameFocusCaptureProps {
  onBlurCapture?(event: FrameFocusEvent<'onBlurCapture'>): void
  onFocusCapture?(event: FrameFocusEvent<'onFocusCapture'>): void
}

type RNThestralUIView = ThestralUIComponent<
  TamaDefer,
  ThestralUIElement,
  RNThestralUIViewNonStyleProps,
  StackStyleBase,
  {}
>

type RNExclusiveTextProps = Omit<RNTextProps, keyof TextProps>
export interface RNThestralUITextNonStyleProps
  extends TextNonStyleProps, RNExclusiveTextProps {}

type RNThestralUIText = ThestralUIComponent<
  TamaDefer,
  ThestralUITextElement,
  RNThestralUITextNonStyleProps,
  TextStylePropsBase,
  {}
>

// fixes issues with TS saying internal type usage is breaking
// see https://discord.com/channels/909986013848412191/1146150253490348112/1146150253490348112
export * from './reactNativeTypes'

// the one platform setup path, shared with `@thestralui/core/internal-runtime`
export { createThestralUI, ThestralUIProvider } from './runtime'

// overwrite web versions:
// putting at the end ensures it overwrites in dist/cjs/index.js
export const View = WebView as any as RNThestralUIView
export const Text = WebText as any as RNThestralUIText

// easily test type declaration output and if it gets messy:

// export const X = styled(WebView, {
//   variants: {
//     abc: {
//       true: {},
//     },
//   } as const,
// })

// export const Y = styled(X, {
//   variants: {
//     zys: {
//       true: {},
//     },
//   } as const,
// })

// export const Z = styled(Y, {
//   variants: {
//     xxx: {
//       true: {},
//     },
//   } as const,
// })

// export const A = styled(Z, {
//   variants: {} as const,
// })

// const zz = <A />

// import { TextInput } from 'react-native'
// export const InputFrame = styled(
//   TextInput,
//   {
//     displayName: 'Input',
//     backgroundColor: 'green',

//     variants: {
//       size: styled.dynamic(() => ({})),

//       // disabled: {
//       //   boolean: () => ({})
//       // },
//     } as const,
//   },
//   {
//     isText: true,
//     },
//   }
// )
