import type { GetProps, GetRef, StylePiece } from '@thestralui/web'
import { styled, stylePieceSymbol, useStyle } from '@thestralui/web'
import React from 'react'
import {
  Platform,
  ScrollView as ReactNativeScrollView,
  type ScrollViewInstance,
  type ScrollViewProps as ReactNativeScrollViewProps,
} from 'react-native'

type NativeScrollViewProps = Omit<ReactNativeScrollViewProps, 'contentContainerStyle'> & {
  contentContainerStyle?: StylePiece | ReactNativeScrollViewProps['contentContainerStyle']
}

const ScrollViewNative = React.forwardRef<ScrollViewInstance, NativeScrollViewProps>(
  ({ contentContainerStyle, ...props }, ref) => {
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
      />
    )
  }
)

export const ScrollView = styled(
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
