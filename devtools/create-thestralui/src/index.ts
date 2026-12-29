#!/usr/bin/env node
import { run } from './cli'

// Each published CLI carries the paths at its own releaseSourceCommit.
run(require('../dist/starter-map.json')).catch((error) => {
  console.error('An unexpected error occurred:', error)
  process.exit(1)
})
