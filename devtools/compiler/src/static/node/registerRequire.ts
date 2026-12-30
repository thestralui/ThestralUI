import { dirname } from 'node:path'
import { buildSync } from 'esbuild'
import { register } from 'esbuild-register/dist/node'
import { createRequire } from 'node:module'

import { esbuildIgnoreFilesRegex } from './bundle'
import { requireThestralUICore } from '../helpers/requireThestralUICore'
import {
  getNativeColorFactories,
  getNativeEvaluationPlatform,
} from '@thestralui/web/nativeColors'
import {
  getStaticEvaluationModuleReplacement,
  isIgnoredStaticEvaluationModule,
} from '../staticEvaluationIgnoredModules'
import type { ThestralUIPlatform } from '../types'

const nameToPaths = {}
const nodeRequire = createRequire(
  typeof __filename === 'string' ? __filename : import.meta.url
)

export const getNameToPaths = () => nameToPaths

const Module = nodeRequire('node:module')

let isRegistered = false
let og: any

class StaticEvaluationError extends Error {
  code = 'THESTRALUI_STATIC_EVALUATION_ERROR' as const

  constructor(
    readonly moduleName: string,
    readonly importer: string,
    readonly failedModule: string,
    readonly reason: string,
    options: ErrorOptions
  ) {
    super(
      `[thestralui] Failed to evaluate module "${failedModule}" imported from "${importer}" while loading the ThestralUI config and configured components.\nReason: ${reason}\nFix the module so it can run in Node during the build. If it is runtime-only and none of its exports create your ThestralUI config or components, add "${moduleName}" to dangerouslyIgnoreStaticEvaluationModules in thestralui.build.ts.`,
      options
    )
  }
}

const compiled: Record<string, unknown> = {}
export function setRequireResult(name: string, result: any) {
  compiled[name] = result
}

// evaluate the whole native dependency graph under the compiler's require hook.
// both export discovery and generated vite facades use this boundary.
export function requireNativeEvaluationModule(
  modulePath: string,
  nativePlatform?: 'ios' | 'android' | 'macos'
) {
  const registration = registerRequire('native', { nativePlatform })
  try {
    return nodeRequire(modulePath)
  } finally {
    registration.unregister()
  }
}

function getStaticExtractionStub(path: string) {
  switch (path) {
    case 'expo-constants':
      return {
        __esModule: true,
        default: {
          executionEnvironment: null,
        },
        ExecutionEnvironment: {
          Bare: 'bare',
          Standalone: 'standalone',
          StoreClient: 'storeClient',
        },
      }
    case 'expo-updates':
      return {
        __esModule: true,
        default: {
          isEnabled: false,
          isUsingEmbeddedAssets: true,
        },
        checkForUpdateAsync: async () => ({ isAvailable: false }),
        fetchUpdateAsync: async () => ({ isNew: false }),
        reloadAsync: async () => {},
      }
    case 'react-native-reanimated': {
      const identity = <T>(value: T) => value
      const sharedValue = <T>(value: T) => ({
        value,
        get: () => value,
        set: (next: T | ((current: T) => T)) => {
          value = typeof next === 'function' ? (next as (current: T) => T)(value) : next
        },
      })
      const Animated = {
        createAnimatedComponent: identity,
        View: () => null,
        Text: () => null,
      }
      return {
        __esModule: true,
        default: Animated,
        cancelAnimation: () => {},
        runOnJS: identity,
        runOnUI: identity,
        useAnimatedReaction: () => {},
        useAnimatedStyle: (callback: () => unknown) => callback(),
        useDerivedValue: (callback: () => unknown) => sharedValue(callback()),
        useSharedValue: sharedValue,
        withDelay: (_delay: number, animation: unknown) => animation,
        withSpring: identity,
        withTiming: identity,
      }
    }
    default:
      return null
  }
}

export function registerRequire(
  platform: ThestralUIPlatform,
  {
    ignoredModules = [],
    nativePlatform,
  }: {
    ignoredModules?: string[]
    nativePlatform?: 'ios' | 'android' | 'macos'
  } = {
    ignoredModules: [],
  }
) {
  // already registered
  if (isRegistered) {
    return {
      thestraluiRequire: nodeRequire,
      unregister: () => {},
    }
  }

  // capture original resolve BEFORE esbuild-register patches it
  // so we can use Node's native exports resolution for @thestralui packages
  const originalResolveFilename = Module._resolveFilename

  const { unregister } = register({
    hookIgnoreNodeModules: false,
    // Prebuilt ESM includes the neutral JS entries alongside their declarations.
    hookMatcher: (filename) => {
      if (
        filename.includes('@thestralui') ||
        /\/(?:node_modules\/thestralui|packages\/thestralui\/types\/entries|packages\/[^/]+(?:\/[^/]+){0,2}\/dist)\//.test(
          filename
        )
      ) {
        return false
      }
      return true
    },
  })

  // esbuild-register's registerTsconfigPaths replaces Module._resolveFilename
  // but tsconfig paths resolution bypasses Node's package exports
  // we need to restore Node's native resolution for @thestralui packages
  const tsconfigPatchedResolve = Module._resolveFilename
  Module._resolveFilename = function (request: string, ...args: any[]) {
    // for @thestralui packages, use Node's native resolution (respects exports)
    if (/^(?:@thestralui\/|thestralui(?:\/|$))/.test(request)) {
      return originalResolveFilename.call(this, request, ...args)
    }
    // for everything else, use tsconfig-paths resolution
    return tsconfigPatchedResolve.call(this, request, ...args)
  }

  if (!og) {
    og = Module.prototype.require // capture esbuild require
  }

  isRegistered = true

  Module.prototype.require = thestraluiRequire

  let nativeModule: Record<string, unknown> | undefined

  function thestraluiRequire(this: any, path: string) {
    const staticExtractionStub = getStaticExtractionStub(path)
    if (staticExtractionStub) {
      return staticExtractionStub
    }

    if (path === 'thestralui' && platform === 'native') {
      return og.apply(this, ['thestralui/native'])
    }

    if (path === 'thestralui/styling') {
      return requireThestralUICore(platform, (path: string) => {
        return og.apply(this, [path])
      })
    }

    const staticEvaluationReplacement = getStaticEvaluationModuleReplacement(path)
    if (staticEvaluationReplacement) {
      if (!(path in compiled)) {
        const replacementPath = nodeRequire.resolve(staticEvaluationReplacement)
        const output = buildSync({
          entryPoints: [replacementPath],
          bundle: true,
          format: 'cjs',
          platform: 'node',
          write: false,
        }).outputFiles[0].text
        const replacementModule = new Module(replacementPath, this)
        replacementModule.filename = replacementPath
        replacementModule.paths = Module._nodeModulePaths(dirname(replacementPath))
        replacementModule._compile(output, replacementPath)
        compiled[path] = replacementModule.exports
      }
      return compiled[path]
    }

    if (
      staticEvaluationReplacement === null ||
      isIgnoredStaticEvaluationModule(path, ignoredModules)
    ) {
      return {}
    }

    if (esbuildIgnoreFilesRegex.test(path)) {
      return {}
    }

    if (path in compiled) {
      return compiled[path]
    }

    if (path === 'react-native-svg' || path === '@thestralui/react-native-svg') {
      return og.apply(this, ['@thestralui/web/svg'])
    }

    if (path === 'react-native/package.json') {
      return og.apply(this, ['react-native-web/package.json'])
    }

    if (platform === 'native' && path === 'react-native') {
      if (!nativeModule) {
        const host = og.apply(this, ['@thestralui/web/react-native-compat/index'])
        const device = nativePlatform || process.env.EXPO_OS || 'ios'
        nativeModule = {
          ...host,
          Platform: { ...host.Platform, ...getNativeEvaluationPlatform(device) },
          ...getNativeColorFactories(device),
        }
      }
      return nativeModule
    }

    if (
      path === '@thestralui/web/react-native-compat/index' ||
      path === 'react-native' ||
      path.startsWith('react-native/') ||
      path === 'react-native-web' ||
      path.startsWith('react-native-web/')
    ) {
      try {
        return og.apply('react-native')
      } catch {
        return og.apply(this, ['@thestralui/web/react-native-compat/index'])
      }
    }

    try {
      // Resolve the Node-safe driver instead of importing a device peer.
      if (path.startsWith('thestralui/animations/')) {
        const options = {
          paths: [this?.filename ? dirname(this.filename) : process.cwd()],
          conditions: new Set(['node', 'require', 'thestralui-compiler']),
        }
        return og.call(this, nodeRequire.resolve(path, options))
      }
      const out = og.apply(this, arguments)
      return out
    } catch (err: any) {
      if (err?.code === 'THESTRALUI_STATIC_EVALUATION_ERROR') {
        throw err
      }
      const importer = this?.filename || this?.id || '<unknown module>'
      const reason = err instanceof Error ? err.message : String(err)
      const failedModule =
        reason.match(/Cannot find native module ['"]([^'"]+)['"]/)?.[1] || path
      throw new StaticEvaluationError(path, importer, failedModule, reason, {
        cause: err,
      })
    }
  }

  return {
    thestraluiRequire,
    unregister: () => {
      unregister()
      isRegistered = false
      Module.prototype.require = og
    },
  }
}
