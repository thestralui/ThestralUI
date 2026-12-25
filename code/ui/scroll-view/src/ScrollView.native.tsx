import type {
  GetProps,
  GetRef,
  StylePiece,
  StackStyleBase,
  TamaDefer,
  ThestralUIComponent,
  ThestralUIComponentPropsBaseBase,
} from '@thestralui/web'
import {
  hooks,
  isThestralUIComponent,
  styled,
  stylePieceSymbol,
  useStyle,
} from '@thestralui/web'
import React from 'react'
import {
  Platform,
  ScrollView as ReactNativeScrollView,
  View,
  type ScrollViewInstance,
  type ScrollViewProps as ReactNativeScrollViewProps,
} from 'react-native'

type NativeScrollViewProps = Omit<ReactNativeScrollViewProps, 'contentContainerStyle'> & {
  contentContainerStyle?: StylePiece | ReactNativeScrollViewProps['contentContainerStyle']
}

// Fabric can flatten a scroll row into the content container. A native
// label then loses the frame in which the system centers its line box. Keep
// that frame for single-caption rows, including compiler-lowered Text.
function retainLabelRow(row: React.ReactNode) {
  if (
    !React.isValidElement<{ collapsable?: boolean; children?: React.ReactNode }>(row) ||
    row.props.collapsable != null ||
    (row.type !== View &&
      !(
        isThestralUIComponent(row.type) &&
        !row.type.staticConfig.isText &&
        !row.type.staticConfig.isHOC
      ))
  )
    return row
  const caption = row.props.children
  if (!React.isValidElement(caption)) return row
  const type = caption.type
  if (
    (isThestralUIComponent(type) && type.staticConfig.isText) ||
    (typeof type !== 'string' && hooks.textStyle?.compiled.has(type))
  ) {
    return React.cloneElement(row, { collapsable: false })
  }
  return row
}

const ScrollViewNative = React.forwardRef<ScrollViewInstance, NativeScrollViewProps>(
  ({ contentContainerStyle, children, ...props }, ref) => {
    const piece =
      contentContainerStyle &&
      typeof contentContainerStyle === 'object' &&
      stylePieceSymbol in contentContainerStyle
        ? (contentContainerStyle as StylePiece)
        : undefined
    const resolved = useStyle(piece)
    return (
      <ReactNativeScrollView
        {...props}
        // Android's edge stretch can intercept successive taps on a form even
        // after its scroll offset has settled. Honor the same opt-out as iOS.
        overScrollMode={
          props.overScrollMode ??
          (Platform.OS === 'android' && props.bounces === false ? 'never' : undefined)
        }
        ref={ref}
        contentContainerStyle={
          (piece
            ? resolved
            : contentContainerStyle) as ReactNativeScrollViewProps['contentContainerStyle']
        }
      >
        {Array.isArray(children)
          ? children.map(retainLabelRow)
          : retainLabelRow(children)}
      </ReactNativeScrollView>
    )
  }
)

export const ScrollView: ThestralUIComponent<
  TamaDefer,
  ScrollViewInstance,
  Omit<ThestralUIComponentPropsBaseBase, 'children'> &
    NativeScrollViewProps &
    React.RefAttributes<ScrollViewInstance>,
  StackStyleBase,
  {},
  { neverFlatten: true }
> = styled(
  ScrollViewNative,
  {
    displayName: 'ScrollView',
    scrollEnabled: true,
  },
  {
    neverFlatten: true,
  }
)

export type ScrollView = GetRef<typeof ScrollView>

export type ScrollViewProps = Omit<
  GetProps<typeof ScrollView>,
  'contentContainerStyle'
> & {
  contentContainerStyle?: StylePiece | ReactNativeScrollViewProps['contentContainerStyle']
}
