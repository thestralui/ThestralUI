import { htmlTemplates } from '../../../styling/html/htmlHosts'
const HostSpan = htmlTemplates.span.type

import { appleKeyboard } from '../../../runtime/ports/keyboard-layout'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { type GetProps } from '../../../styling/types/types'
import { isIos, isWeb } from '../../../runtime/environment'
import { styled } from '../../../styling/styled'
import { Text } from '../../../styling/types/native-view'
import { useDidFinishSSR } from '../../../runtime/hydration'
import { keyStyle } from './key-style'
import { VisuallyHidden } from '../visually-hidden'

const KbdFrame = styled(Text, {
  displayName: 'Kbd',
  fontFamily: 'body',
  color: 'color',
  backgroundColor: 'background',
  borderColor: 'border-color',
  borderWidth: 1,
  borderStyle: 'solid',
  borderRadius: 'sm',
  alignSelf: 'flex-start',
  ...keyStyle,
  ...(isWeb && {
    render: htmlTemplates.kbd.type,
    display: 'inline-block',
    whiteSpace: 'nowrap',
    unicodeBidi: 'isolate',
  }),

  variants: {
    size: {
      small: { fontSize: 'xs', paddingInline: '1', paddingBlock: '0.5' },
      medium: { fontSize: 'sm', paddingInline: '1.5', paddingBlock: '1' },
      large: { fontSize: 'base', paddingInline: '2', paddingBlock: '1.5' },
    },
  } as const,
  defaultVariants: { size: 'medium' },
})

type KeyPlatform = 'apple' | 'pc'

type KeyOptions = {
  /** A single key or a shortcut in press order. Mod is Command on Apple and Control on PC. */
  keys?: string | readonly string[]
  /** Override the detected keyboard platform, including during server rendering. */
  platform?: KeyPlatform
}

export type KbdProps = GetProps<typeof KbdFrame> & KeyOptions

function keyNames(key: string, apple: boolean): [symbol: string, spoken: string] {
  switch (key.toLowerCase()) {
    case 'mod':
      return apple ? ['⌘', 'Command'] : ['Ctrl', 'Control']
    case 'cmd':
    case 'command':
    case 'meta':
      return apple ? ['⌘', 'Command'] : ['Meta', 'Meta']
    case 'ctrl':
    case 'control':
      return ['Ctrl', 'Control']
    case 'alt':
    case 'option':
      return apple ? ['⌥', 'Option'] : ['Alt', 'Alt']
    case 'shift':
      return [apple ? '⇧' : 'Shift', 'Shift']
    default:
      return [key, key]
  }
}

function usesAppleKeyboard(hydrated: boolean) {
  if (!isWeb) return isIos
  return hydrated && appleKeyboard()
}

export const Kbd = createStyledHOC(KbdFrame, function Kbd(options: KeyOptions, ref) {
  const {
    keys,
    platform,
    children,
    'aria-label': ariaLabel,
    accessible = true,
    accessibilityHint,
    accessibilityLabel,
    ...props
  }: KbdProps = options
  const direction =
    keys && typeof keys !== 'string' && keys.length > 1 ? 'ltr' : undefined
  const hydrated = useDidFinishSSR()
  const apple = platform ? platform === 'apple' : usesAppleKeyboard(hydrated)
  let display = children
  let label = ariaLabel ?? accessibilityLabel
  if (keys !== undefined) {
    const symbols: string[] = []
    const names: string[] = []
    for (const key of typeof keys === 'string' ? [keys] : keys) {
      const [symbol, name] = keyNames(key, apple)
      symbols.push(symbol)
      names.push(name)
    }
    display = symbols.join(apple ? '' : '+')
    label ??= names.join(' + ')
  }

  if (!isWeb) {
    return (
      <KbdFrame
        ref={ref}
        direction={direction}
        accessible={accessible}
        accessibilityRole="text"
        accessibilityLabel={label}
        accessibilityHint={accessibilityHint}
        {...props}
      >
        {display}
      </KbdFrame>
    )
  }

  return (
    <KbdFrame ref={ref} direction={direction} {...props}>
      {label !== undefined && label !== display ? (
        <>
          <HostSpan aria-hidden="true">{display}</HostSpan>
          <VisuallyHidden>{label}</VisuallyHidden>
        </>
      ) : (
        display
      )}
    </KbdFrame>
  )
})
