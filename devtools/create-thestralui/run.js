#!/usr/bin/env node

if (require.main === module) main()

function main() {
  return require('./dist/index.cjs').main()
}
