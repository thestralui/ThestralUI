export let inheritedDirection: (node: unknown) => boolean | undefined

export let trackWidth: (node: unknown) => number | undefined

export function bindSwitch(host: {
  inheritedDirection: typeof inheritedDirection
  trackWidth: typeof trackWidth
}) {
  ;({ inheritedDirection, trackWidth } = host)
}
