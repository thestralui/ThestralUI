import {
  hooks as rendererHooks,
  setupHooks as installHooks,
} from './helpers/rendererHooks'

// Keep the public hooks typed against the full renderer without pulling the
// regular frontend declarations into the private entry.
export const hooks: InternalHooks = rendererHooks
export const setupHooks: (next: InternalHooks) => void = installHooks

type InternalHooks = typeof rendererHooks
