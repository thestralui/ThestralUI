import type { GetProps, GetRef, StylePiece } from '@thestralui/web'
import { styled, useStyle } from '@thestralui/web'
import React from 'react'
import {
  Platform,
  ScrollView as ReactNativeScrollView,
  type ScrollViewInstance,
  type ScrollViewProps as ReactNativeScrollViewProps,
} from 'react-native'

type NativeScrollViewProps = Omit<ReactNativeScrollViewProps, 'contentContainerStyle'> & {
  contentContainerStyle?: StylePiece
}

const ScrollViewNative = React.forwardRef<ScrollViewInstance, NativeScrollViewProps>(
  ({ contentContainerStyle, ...props }, ref) => (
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
        useStyle(
          contentContainerStyle
        ) as ReactNativeScrollViewProps['contentContainerStyle']
      }
    />
  )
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
  contentContainerStyle?: StylePiece
}
