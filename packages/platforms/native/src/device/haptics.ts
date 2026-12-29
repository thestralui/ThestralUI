export function performHaptic<Feedback>(
  host: { feedback?(kind: Feedback): Promise<void> } | undefined,
  kind: Feedback
) {
  void host?.feedback?.(kind)?.catch(() => {})
}
