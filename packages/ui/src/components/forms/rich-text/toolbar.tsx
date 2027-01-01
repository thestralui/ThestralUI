import type { RichCommand, RichState } from '@thestralui/contracts/input/rich-text'
import { isWeb } from '../../../runtime/environment'
import { View } from '../../../styling/types/native-view'
import { Button } from '../../actions/button/button.skin'
import { ScrollView } from '../../layout/scroll-view'
import { nativeControlTarget } from '../../native-control-target'
import type { RichTextLabels } from './rich-text.types'

const actions: [RichCommand, string, string?][] = [
  ['bold', 'Bold', 'B'],
  ['italic', 'Italic', 'I'],
  ['underline', 'Underline', 'U'],
  ['strike', 'Strikethrough', 'S̶'],
  ['code', 'Inline code', '</>'],
  ['link', 'Link'],
  ['undo', 'Undo'],
  ['redo', 'Redo'],
  ['unorderedList', 'Bulleted list', '• ≡'],
  ['orderedList', 'Numbered list', '1. ≡'],
  ['blockquote', 'Quote', '“ ”'],
  ['h1', 'Heading 1', 'H1'],
  ['h2', 'Heading 2', 'H2'],
  ['h3', 'Heading 3', 'H3'],
  ['h4', 'Heading 4', 'H4'],
  ['h5', 'Heading 5', 'H5'],
  ['h6', 'Heading 6', 'H6'],
]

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
  return (
    <ScrollView
      horizontal
      flexGrow={0}
      maxWidth="100%"
      keyboardShouldPersistTaps="always"
    >
      <View
        role="group"
        aria-label={labels?.toolbar ?? 'Formatting'}
        flexDirection="row"
        gap={4}
        padding={6}
        {...(isWeb && { onMouseDownCapture: (event) => event.preventDefault() })}
      >
        {actions.map(([key, fallback, glyph]) => {
          const format = key === 'undo' || key === 'redo' ? undefined : state[key]
          const active = key === 'undo' || key === 'redo' ? undefined : !!format?.isActive
          const disabled =
            key === 'undo' ? !undo : key === 'redo' ? !redo : format?.isBlocking
          const label = labels?.[key] ?? fallback
          return (
            <Button
              key={key}
              native={system}
              size="sm"
              variant={active ? 'filled' : 'bordered'}
              minWidth={Math.max(36, nativeControlTarget.minimum)}
              aria-label={label}
              aria-pressed={active}
              {...(!isWeb &&
                active !== undefined && {
                  accessibilityState: { selected: active, disabled: !!disabled },
                })}
              disabled={disabled}
              testID={testID && testID + '-' + key}
              onPress={() => run(key)}
              {...(isWeb && { title: label })}
            >
              {glyph ?? label}
            </Button>
          )
        })}
      </View>
    </ScrollView>
  )
}
