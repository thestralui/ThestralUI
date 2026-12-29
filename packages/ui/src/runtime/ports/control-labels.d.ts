export const controlLabels: {
  register(id: string, text: string): () => void
  subscribe(id: string, update: () => void): () => void
  read(id: string): string | undefined
}
