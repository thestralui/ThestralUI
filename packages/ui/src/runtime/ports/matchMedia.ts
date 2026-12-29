import type { MatchMedia } from '@thestralui/contracts/environment/viewport'

export let matchMedia: MatchMedia

export function bindMatchMedia(host: { matchMedia: typeof matchMedia }) {
  ;({ matchMedia } = host)
}
