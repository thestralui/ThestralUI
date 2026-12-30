#!/usr/bin/env node
const fs = require('fs')
const path = require('path')
const { discoverWorkspaces } = require('./workspaces.ts')

const root = path.join(__dirname, '../..')
let totalFixed = 0

for (const { root: directory, manifest: pkg } of discoverWorkspaces(root)) {
  const file = path.join(directory, 'package.json')
  if (!pkg.exports || typeof pkg.exports !== 'object') continue

  let modified = false

  for (const key in pkg.exports) {
    const exp = pkg.exports[key]
    if (typeof exp !== 'object' || exp === null) continue

    // Preserve explicit browser targets, including the application setup graph.
    if (exp.import && !('browser' in exp)) {
      exp.browser = exp.import
      modified = true
    }

    // A compiler evaluating a native config can also set platform conditions.
    // Native declarations must win over the general types fallback.
    const idealOrder = [
      ...(exp['react-native']?.types
        ? ['thestralui-compiler', 'react-native', 'types']
        : ['types', 'thestralui-compiler', 'react-native']),
      'browser',
      'module',
      'import',
      'require',
      'default',
    ]
    const keys = Object.keys(exp)
    const sortedKeys = [...keys].sort((a, b) => {
      const aIdx = idealOrder.indexOf(a)
      const bIdx = idealOrder.indexOf(b)
      if (aIdx === -1 && bIdx === -1) return 0
      if (aIdx === -1) return 1
      if (bIdx === -1) return -1
      return aIdx - bIdx
    })

    if (JSON.stringify(keys) !== JSON.stringify(sortedKeys)) {
      const reordered = {}
      for (const k of sortedKeys) {
        reordered[k] = exp[k]
      }
      pkg.exports[key] = reordered
      modified = true
    }
  }

  if (modified) {
    fs.writeFileSync(file, JSON.stringify(pkg, null, 2) + '\n')
    totalFixed++
    console.log('Fixed:', path.relative(root, file))
  }
}

console.log(`\nTotal fixed: ${totalFixed}`)
