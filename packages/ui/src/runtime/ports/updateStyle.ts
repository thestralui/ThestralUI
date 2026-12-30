export let updateStyle: (id: string, rules: string[]) => void

export function bindUpdateStyle(host: { updateStyle: typeof updateStyle }) {
  ;({ updateStyle } = host)
}
