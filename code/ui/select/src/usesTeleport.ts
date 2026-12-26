// DOM portals always need the Select context to be forwarded.
export function usesTeleport(): boolean {
  return false
}
