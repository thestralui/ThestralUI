export let webPropsToSkip: object = {}

export function bindWebPropsToSkip(host: { webPropsToSkip: typeof webPropsToSkip }) {
  ;({ webPropsToSkip } = host)
}
