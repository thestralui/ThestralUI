const { dirname, relative, sep } = require('node:path')

// The disposable app and its installed packages may live in different
// directories. Turbopack needs both sides of the node_modules link in scope.
const next = require.resolve('next/package.json')
let root = __dirname
while (relative(root, next).startsWith('..' + sep)) root = dirname(root)

/** @type {import('next').NextConfig} */
module.exports = {
  typescript: {
    ignoreBuildErrors: true,
  },
  transpilePackages: ['react-native-web'],
  experimental: {
    scrollRestoration: true,
  },
  turbopack: {
    root,
    resolveAlias: {
      'react-native': 'react-native-web',
    },
  },
}
