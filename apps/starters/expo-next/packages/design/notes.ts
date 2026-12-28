export interface Note {
  id: string
  title: string
  place: string
  body: string
}

export const initialNotes: Note[] = [
  {
    id: 'trail',
    title: 'Trail survey',
    place: 'Pine Ridge',
    body: 'The eastern path is clear to the lookout. Follow the ridge for a view of the river crossing.',
  },
  {
    id: 'shore',
    title: 'Shoreline observations',
    place: 'Heron Lake',
    body: 'Herons return to the reeds along the northern bank at dusk. The inlet offers the clearest view.',
  },
]

export function renameNote(note: Note, draft: string): Note | null {
  const title = draft.trim()
  return title ? { ...note, title } : null
}
