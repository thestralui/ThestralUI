import { PlatformColor } from '../../../styling/ports/native-host'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { hooks } from '../../../styling/hosts'
import { isAndroid, isIos } from '../../../runtime/environment'
import { SystemLabel } from '../../../styling/systemLabel'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import { use, useMemo, type ReactNode } from 'react'
import { getTypography } from '../../../styling/typography/typographyTokens'

const iosBody = getTypography('body', { platform: 'ios' })
const materialBody = getTypography('body', {
  platform: 'android',
  roles: {
    body: { size: 16, leading: 1.5, letterSpacing: 0.5 },
  },
})

function appearance(dark: boolean, surface: boolean) {
  if (isIos)
    return {
      color: PlatformColor?.('labelColor') ?? (dark ? '#ffffff' : '#000000'),
      fontSize: iosBody.size,
    }
  if (!isAndroid) return null
  const colors =
    getNativeCapabilities().modules.ThestralMaterialControls?.systemColors?.(dark)
  if (!colors) return null
  // Compose surfaces inherit bodyLarge. A stand-alone MaterialTextView
  // inherits the framework's default type and the secondary foreground.
  return surface
    ? {
        color: colors.systemLabel,
        fontSize: materialBody.size,
        lineHeight: materialBody.lineHeight,
        letterSpacing: materialBody.letterSpacing,
        includeFontPadding: false,
      }
    : { color: colors.systemSecondaryLabel }
}

export function useInlineText() {
  const ancestor = hooks.getBaseViews?.().TextAncestor
  return !!ancestor && !!use(ancestor)
}

// Native host selection is separate from styling. Partition the metadata once
// and leave every authored style value untouched for the normal styled frame.
export function withPlainLabel<P extends Record<string, any>, R>(
  fallback: (props: P, ref: R) => ReactNode
) {
  return function Label(props: P, ref: R) {
    const defaults = hooks.textStyle?.useStyle(hooks.getBaseViews?.().TextAncestor)
    return (
      (!ref && defaults && !defaults.inline && plainSystemLabel(props)) ||
      fallback(props, ref)
    )
  }
}

// A native label cannot own inline runs, styling, press handlers or a Text ref.
// Only delegate the plain text contract and forward its accessibility metadata.
export function plainSystemLabel(
  props: Record<string, any>,
  typography: 'body' | 'bodyLarge' | 'link' = 'body',
  href?: string
) {
  const { modules } = getNativeCapabilities()
  const host = isAndroid ? modules.ThestralMaterialControls : modules.ThestralComponents
  if (!host?.plainLabels) return null
  const {
    children,
    testID,
    nativeID,
    onLayout,
    accessible,
    accessibilityLabel,
    ...other
  } = props
  for (const key in other) if (key !== 'data-disable-theme') return null
  let text = ''
  for (const child of Array.isArray(children) ? children : [children]) {
    if (typeof child !== 'string' && typeof child !== 'number') return null
    text += child
  }
  if (!text) return null
  if (typography === 'link')
    return onLayout ? null : <SystemLabel text={text} typography="link" href={href} />
  return (
    <SystemLabel
      text={text}
      typography={typography}
      href={href}
      testID={testID}
      nativeID={nativeID}
      onLayout={onLayout}
      accessible={accessible}
      accessibilityLabel={accessibilityLabel}
    />
  )
}

export function BodyTextProvider({
  children,
  surface = false,
  passThrough,
}: {
  children?: ReactNode
  surface?: boolean
  passThrough?: boolean
}) {
  const dark = useThemeScheme() === 'dark'
  const value = useMemo(() => {
    const style = appearance(dark, surface)
    return (
      style && {
        style,
        render: (props: Record<string, any>) =>
          plainSystemLabel(props, surface ? 'bodyLarge' : 'body'),
      }
    )
  }, [dark, surface])
  const Context = hooks.textStyle?.Context
  if (!Context) return children
  // Raised surfaces inherit the surrounding body style without reparenting editors.
  return <Context value={passThrough ? use(Context) : value}>{children}</Context>
}

export function useBodyTextStyle() {
  const defaults = hooks.textStyle?.useStyle(hooks.getBaseViews?.().TextAncestor)
  if (!defaults) return
  const { color, lineHeight, fontSize, ...rest } = defaults.style
  return {
    inline: defaults.inline,
    render: defaults.render,
    style: {
      ...(color != null && { color }),
      ...(fontSize && { fontSize }),
      ...(lineHeight && fontSize && { lineHeight: lineHeight / fontSize }),
      ...rest,
    },
  }
}
