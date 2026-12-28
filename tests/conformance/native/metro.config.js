// vanilla Expo monorepo metro config (mirrors apps/expo-go) — resolves @thestralui/* from the
// workspace source, NO withThestralUI (we test the pure runtime className→style path on native).
const { getDefaultConfig } = require('expo/metro-config')
const path = require('path')

const projectRoot = __dirname
const monorepoRoot = path.resolve(projectRoot, '../../..')

const config = getDefaultConfig(projectRoot)

config.resolver.blockList = [/apps\/docs-site\//, /code\/.*\/__tests__\//]

config.watchFolders = [monorepoRoot]
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
]

module.exports = config
