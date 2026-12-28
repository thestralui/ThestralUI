const { getDefaultConfig } = require('expo/metro-config')
const path = require('path')

const projectRoot = __dirname
const monorepoRoot = path.resolve(projectRoot, '../..')

const config = getDefaultConfig(projectRoot)

// block unnecessary directories from metro file crawling
config.resolver.blockList = [
  /(?:code|apps|tests)\/.*\/__tests__\//,
  /tests\/e2e\/maestro\/.*\/\.maestro\//,
]

config.watchFolders = [monorepoRoot]
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
]

// no withThestralUI, no unstable_conditionNames - pure vanilla
module.exports = config
