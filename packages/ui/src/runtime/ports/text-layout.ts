export let renderedText: (event: {
  nativeEvent: {
    lines: readonly {
      text: string
    }[]
  }
}) => string

export function bindTextLayout(host: { renderedText: typeof renderedText }) {
  ;({ renderedText } = host)
}
