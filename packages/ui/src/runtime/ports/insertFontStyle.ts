export let insertFontStyle: (id: string, cssRuleSets: string) => void

export function bindInsertFontStyle(host: { insertFontStyle: typeof insertFontStyle }) {
  ;({ insertFontStyle } = host)
}
