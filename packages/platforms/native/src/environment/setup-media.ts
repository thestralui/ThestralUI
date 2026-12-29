import type { MatchMedia } from '../../../../contracts/src/environment/viewport'

export function createMediaSetup(
  register: (match: MatchMedia) => void,
  match: MatchMedia
) {
  return function setupMedia<Media extends Record<string, any>>(media: Media): Media {
    register(match)
    return media
  }
}
