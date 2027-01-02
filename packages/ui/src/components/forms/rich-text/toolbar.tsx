import type { RichCommand, RichState } from '@thestralui/contracts/input/rich-text'
import { isWeb } from '../../../runtime/environment'
import { Path, Svg } from '../../../runtime/ports/vector'
import { useTheme } from '../../../styling/theme/useTheme'
import { View } from '../../../styling/types/native-view'
import { Button } from '../../actions/button/button.skin'
import { useControlSymbolSize } from '../../media/icon/use-control-symbol-size'
import { nativeControlTarget } from '../../native-control-target'
import type { RichTextLabels } from './rich-text.types'

const groups: [RichCommand, string][][] = [
  [
    ['bold', 'Bold'],
    ['italic', 'Italic'],
    ['underline', 'Underline'],
    ['strike', 'Strikethrough'],
    ['code', 'Inline code'],
  ],
  [
    ['h1', 'Heading 1'],
    ['h2', 'Heading 2'],
    ['h3', 'Heading 3'],
    ['h4', 'Heading 4'],
    ['h5', 'Heading 5'],
    ['h6', 'Heading 6'],
  ],
  [
    ['unorderedList', 'Bulleted list'],
    ['orderedList', 'Numbered list'],
    ['blockquote', 'Quote'],
  ],
  [['link', 'Link']],
  [
    ['undo', 'Undo'],
    ['redo', 'Redo'],
  ],
]

const heading = 'M3 5v14M13 5v14M3 12h10'
const paths: Record<RichCommand, string> = {
  bold: 'M6 4h7a4 4 0 0 1 0 8H6m7 0h1a4 4 0 0 1 0 8H6V4',
  italic: 'M10 4h9M5 20h9M15 4 9 20',
  underline: 'M6 4v7a6 6 0 0 0 12 0V4M4 21h16',
  strike: 'M17 7c-1-5-11-4-11 0 0 3 3 4 6 5m5 3c2 6-10 7-11 2M3 12h18',
  code: 'm7 7-5 5 5 5m10-10 5 5-5 5m-3-13-4 16',
  h1: heading + 'M17 13l2-2v8',
  h2: heading + 'M17 13a2 2 0 1 1 4 0c0 2-4 4-4 6h4',
  h3: heading + 'M17 11h4l-3 4c4-1 4 5-1 4',
  h4: heading + 'M17 11v5h5m-2-5v8',
  h5: heading + 'M21 11h-4v4c6-2 5 6 0 4',
  h6: heading + 'M21 11c-3 0-4 3-4 6a2 2 0 1 0 4 0 2 2 0 0 0-4 0',
  unorderedList: 'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',
  orderedList: 'M10 7h11M10 17h11M3 5l1-1v5m-1 0h2M2 15a2 2 0 1 1 4 0c0 2-4 3-4 5h4',
  blockquote: 'M4 6h6v7q0 4-5 6l-1-2q3-1 3-5H4zM14 6h6v7q0 4-5 6l-1-2q3-1 3-5h-3z',
  link: 'M10 14l4-4m-5 1 5-5a4 4 0 0 1 6 6l-3 3m-2-2-5 5a4 4 0 0 1-6-6l3-3',
  undo: 'M4 10h10a6 6 0 0 1 0 12h-3M9 5l-5 5 5 5',
  redo: 'M20 10H10a6 6 0 0 0 0 12h3m2-17 5 5-5 5',
}

type Props = {
  system: boolean
  testID?: string
  labels?: RichTextLabels
  state: RichState
  undo: boolean
  redo: boolean
  run: (command: RichCommand) => void
}

export function Toolbar({ system, testID, labels, state, undo, redo, run }: Props) {
  const theme = useTheme()
  const size = Math.max(30, nativeControlTarget.minimum)
  const iconSize = Math.min(
    size - 10,
    useControlSymbolSize({ baseSize: isWeb ? 18 : 21 })
  )
  const deviceButton = system && !isWeb
  return (
    <View
      role="group"
      aria-label={labels?.toolbar ?? 'Formatting'}
      flexDirection="row"
      flexWrap="wrap"
      columnGap={8}
      rowGap={4}
      padding={6}
      borderBottomWidth={1}
      borderColor="border-color"
      {...(isWeb && { onMouseDownCapture: (event) => event.preventDefault() })}
    >
      {groups.map((group) => (
        <View key={group[0]![0]} flexDirection="row" flexWrap="wrap" maxWidth="100%">
          {group.map(([key, fallback]) => {
            const format = key === 'undo' || key === 'redo' ? undefined : state[key]
            const active =
              key === 'undo' || key === 'redo' ? undefined : !!format?.isActive
            const disabled =
              key === 'undo' ? !undo : key === 'redo' ? !redo : format?.isBlocking
            const label = labels?.[key] ?? fallback
            const icon = (
              <View
                aria-hidden
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                pointerEvents="none"
                position="absolute"
                inset={0}
                alignItems="center"
                justifyContent="center"
                opacity={disabled ? 0.35 : 1}
              >
                <Svg width={iconSize} height={iconSize} viewBox="0 0 24 24">
                  <Path
                    d={paths[key]}
                    fill="none"
                    stroke={theme.color?.val ?? '#333'}
                    strokeWidth={key === 'bold' ? 3 : 2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              </View>
            )
            return (
              <View
                key={key}
                position="relative"
                width={size}
                height={size}
                borderRadius={system ? size / 2 : 7}
                backgroundColor={active ? 'color/15' : 'transparent'}
              >
                <Button
                  native={system}
                  size="sm"
                  variant="quiet"
                  width={size}
                  height={size}
                  minHeight={size}
                  aria-label={label}
                  aria-pressed={active}
                  {...(!isWeb &&
                    active !== undefined && {
                      accessibilityState: { selected: active, disabled: !!disabled },
                    })}
                  disabled={disabled}
                  testID={testID && testID + '-' + key}
                  onPress={() => run(key)}
                  {...(isWeb && { title: label, padding: 0 })}
                >
                  {/* System buttons accept only titles or platform symbols. Keep
                      their touch target and paint the same icon over the title. */}
                  {deviceButton ? ' ' : icon}
                </Button>
                {deviceButton && icon}
              </View>
            )
          })}
        </View>
      ))}
    </View>
  )
}
