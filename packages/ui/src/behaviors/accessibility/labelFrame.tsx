import { useState } from 'react'
import { isAndroid } from '../../runtime/environment'
import { useThemeScheme } from '../../styling/theme/useThemeName'
import { useNativePressCaption } from './nativeControlLabels'
import type { SystemLabelProps } from '../../styling/systemLabel'

type Size = { width: number; height: number }
export function bindSystemLabel(Label: React.ComponentType<Record<string, unknown>>) {
  // A static label participates in Yoga using the platform text control's
  // metrics. Native link and count labels defer actions to their parent.
  return function SystemLabel({
    text,
    typography = 'body',
    href,
    dark,
    accessible = typography !== 'badge' && typography !== 'link',
    heading,
    accessibilityLabel,
    style,
    ...props
  }: SystemLabelProps) {
    const scheme = useThemeScheme()
    useNativePressCaption(accessible ? (accessibilityLabel ?? text) : undefined)
    const [size, setSize] = useState<Size>()
    return (
      <Label
        {...props}
        testID={isAndroid ? undefined : props.testID}
        accessible={false}
        pointerEvents="none"
        configuration={{
          text,
          typography,
          href,
          dark: dark ?? scheme === 'dark',
          accessible,
          heading,
          label: accessibilityLabel,
          ...(isAndroid && { testID: props.testID }),
        }}
        style={[{ maxWidth: '100%' }, size, style]}
        onIntrinsicSize={({ nativeEvent }: { nativeEvent: Size }) =>
          setSize({ width: nativeEvent.width, height: nativeEvent.height })
        }
      />
    )
  }
}
