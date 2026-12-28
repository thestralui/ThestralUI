import assert from 'node:assert/strict'
import { test } from 'node:test'
import { renameNote, initialNotes } from './notes.ts'

test('renaming trims the title and preserves the original note', () => {
  const original = initialNotes[0]!
  const renamed = renameNote(original, '  Ridge walk  ')
  assert.deepEqual(renamed, { ...original, title: 'Ridge walk' })
  assert.equal(original.title, 'Trail survey')
})

test('a blank title cannot replace an existing title', () => {
  assert.equal(renameNote(initialNotes[0]!, ' \t '), null)
})
