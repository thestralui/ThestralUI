export let controlLabels: {
  register(id: string, text: string): () => void
  subscribe(id: string, update: () => void): () => void
  read(id: string): string | undefined
}

export function bindControlLabels(host: { controlLabels: typeof controlLabels }) {
  ;({ controlLabels } = host)
}
