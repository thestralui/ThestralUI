// A lazy import after setup installs its own hosts immediately. Repeated setup
// restores the same live bindings, including replacements made by adapters.
type Install = () => void
const pending = new Set<Install>()
let active = false

export function request(actions: Install[]) {
  for (const install of actions) {
    if (pending.has(install)) continue
    pending.add(install)
    if (active) install()
  }
}

export function installRequestedHosts() {
  active = true
  for (const install of pending) install()
}
