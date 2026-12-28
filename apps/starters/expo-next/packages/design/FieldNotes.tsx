'use client'

import { useState } from 'react'
import {
  Button,
  H1,
  H2,
  Input,
  Label,
  Paragraph,
  ScrollView,
  Sheet,
  styled,
  ThestralUIProvider,
  XStack,
  YStack,
} from 'thestralui'
import { config } from './config'
import { initialNotes, renameNote, type Note } from './notes'

const NoteColumn = styled(YStack, {
  w: config.tokens.width.full,
  maxW: config.tokens.maxWidth['2xl'],
  self: 'center',
  p: 'gutter',
})

type ColorScheme = 'light' | 'dark'

export function FieldNotes({ systemTheme = 'light' }: { systemTheme?: ColorScheme }) {
  const [chosenTheme, setTheme] = useState<ColorScheme>()
  const theme = chosenTheme ?? systemTheme
  const [notes, setNotes] = useState(initialNotes)
  const [selectedId, selectNote] = useState<string | null>(null)
  const selected = notes.find((note) => note.id === selectedId)

  return (
    <ThestralUIProvider config={config} defaultTheme={theme} disableInjectCSS>
      <ScrollView flex={1} bg="background" testID="notes-screen">
        <NoteColumn gap="6">
          <XStack justify="flex-end">
            <Button
              testID="change-theme"
              variant="quiet"
              onPress={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            >
              {theme === 'light' ? 'Use dark mode' : 'Use light mode'}
            </Button>
          </XStack>
          {selected ? (
            <>
              <Button
                testID="back-to-notes"
                self="flex-start"
                variant="outlined"
                onPress={() => selectNote(null)}
              >
                Back to notes
              </Button>
              <YStack gap="2">
                <Paragraph color="color-11">{selected.place}</Paragraph>
                <H1>{selected.title}</H1>
              </YStack>
              <Paragraph>{selected.body}</Paragraph>
              <NoteEditor
                note={selected}
                onSave={(updated) =>
                  setNotes((current) =>
                    current.map((note) => (note.id === updated.id ? updated : note))
                  )
                }
              />
            </>
          ) : (
            <>
              <H1>Field notes</H1>
              <YStack gap="3">
                {notes.map((note) => (
                  <Button
                    key={note.id}
                    testID={`open-${note.id}`}
                    aria-label={note.title}
                    variant="outlined"
                    justify="space-between"
                    onPress={() => selectNote(note.id)}
                  >
                    <Button.Text>{note.title}</Button.Text>
                    <Button.Text color="color-11">{note.place}</Button.Text>
                  </Button>
                ))}
              </YStack>
            </>
          )}
        </NoteColumn>
      </ScrollView>
    </ThestralUIProvider>
  )
}

function NoteEditor({ note, onSave }: { note: Note; onSave: (note: Note) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const [invalid, setInvalid] = useState(false)

  function save(title: string) {
    const updated = renameNote(note, title)
    if (!updated) {
      setInvalid(true)
      return
    }
    onSave(updated)
    setDraft(null)
  }

  return (
    <>
      <Button
        testID="edit-note"
        theme="accent"
        self="flex-start"
        onPress={() => {
          setInvalid(false)
          setDraft(note.title)
        }}
      >
        Edit note
      </Button>
      <Sheet
        modal
        aria-label="Edit note"
        open={draft !== null}
        onOpenChange={(open: boolean) => {
          if (!open) setDraft(null)
        }}
        snapPointsMode="fit"
        moveOnKeyboardChange
        transition="medium"
      >
        <Sheet.Overlay />
        <Sheet.Handle />
        <Sheet.Container>
          <Sheet.Background />
          <Sheet.ScrollView keyboardShouldPersistTaps="handled">
            <NoteColumn gap="4">
              <H2>Edit note</H2>
              <YStack gap="1">
                <Label htmlFor="note-title">Note title</Label>
                <Input
                  id="note-title"
                  testID="note-title"
                  aria-label="Note title"
                  aria-invalid={invalid}
                  value={draft ?? ''}
                  onChangeText={(value) => {
                    setInvalid(false)
                    setDraft(value)
                  }}
                  enterKeyHint="done"
                  submitBehavior="submit"
                  onSubmitEditing={({ nativeEvent }) => save(nativeEvent.text)}
                />
                {invalid && <Paragraph role="alert">Enter a note title.</Paragraph>}
              </YStack>
              <XStack gap="3" flexWrap="wrap">
                <Button
                  testID="save-note"
                  theme="accent"
                  onPress={() => save(draft ?? '')}
                >
                  Save changes
                </Button>
                <Button variant="outlined" onPress={() => setDraft(null)}>
                  Cancel
                </Button>
              </XStack>
            </NoteColumn>
          </Sheet.ScrollView>
        </Sheet.Container>
      </Sheet>
    </>
  )
}
