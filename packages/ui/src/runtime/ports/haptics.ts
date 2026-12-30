export let performHaptic: <Feedback>(
  host:
    | {
        feedback?(kind: Feedback): Promise<void>
      }
    | undefined,
  kind: Feedback
) => void

export function bindHaptics(host: { performHaptic: typeof performHaptic }) {
  ;({ performHaptic } = host)
}
