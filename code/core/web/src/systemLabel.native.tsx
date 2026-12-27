import { nativeControlView } from '@thestralui/native'
import { useState } from 'react'
import { useThemeScheme } from './hooks/useThemeName'
import { useNativePressCaption } from './helpers/nativeControlLabels'
import type { SystemLabelProps } from './systemLabel'

type Size = { width: number; height: number }
const Label = nativeControlView('SystemLabel')

// A static label participates in Yoga using the platform text control's
// metrics. Native link and count labels defer actions to their parent.
export function SystemLabel({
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
      }}
      style={[{ maxWidth: '100%' }, size, style]}
      onIntrinsicSize={({ nativeEvent }: { nativeEvent: Size }) =>
        setSize({ width: nativeEvent.width, height: nativeEvent.height })
      }
    />
  )
}
