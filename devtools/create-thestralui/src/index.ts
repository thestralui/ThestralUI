import { run } from './cli'

export function main() {
  // Each published CLI carries the paths at its own releaseSourceCommit.
  return run(require('../dist/starter-map.json')).catch((error) => {
    console.error('An unexpected error occurred:', error)
    process.exit(1)
  })
}
