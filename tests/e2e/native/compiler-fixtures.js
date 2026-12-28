const { execFileSync } = require('node:child_process')
const { createHash } = require('node:crypto')
const {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} = require('node:fs')
const { tmpdir } = require('node:os')
const { basename, join, normalize, sep } = require('node:path')

const compilerFixtures = [
  {
    testFile: 'tests/e2e/native/CompilerExtraction.test.ts',
    sourceFile: 'src/usecases/CompilerExtraction.tsx',
    nativeFile: 'src/usecases/CompilerExtraction.native.tsx',
    // calibrated to plan.stats.flattened — the old 18 counted _withStableStyle
    // wrapper strings, which the plan-based counter replaced
    extraArgs: ['--expect-optimizations', '8'],
  },
  {
    testFile: 'tests/e2e/native/CompilerTernaryActive.test.ts',
    sourceFile: 'src/usecases/CompilerTernaryActive.tsx',
    nativeFile: 'src/usecases/CompilerTernaryActive.native.tsx',
    checkedIn: true,
    extraArgs: [],
  },
  {
    testFile: 'tests/e2e/native/NativeRegistryCorrectness.test.ts',
    sourceFile: 'src/usecases/NativeRegistryCorrectnessCase.tsx',
    nativeFile: 'src/usecases/NativeRegistryCorrectnessCase.native.tsx',
    checkedIn: true,
    extraArgs: [],
    env: { THESTRALUI_NATIVE_FAST_PATH: '1' },
  },
]

const projectRoot = join(__dirname, '../../../apps/harness')

function normalizeTestPath(testFile) {
  return normalize(testFile).replace(/\\/g, '/')
}

function getSelectedTestFiles() {
  const envTestFiles = (process.env.THESTRALUI_DETOX_TEST_FILES || '')
    .split(/\s+/)
    .map((entry) => entry.trim())
    .filter(Boolean)

  if (envTestFiles.length > 0) {
    return envTestFiles.map(normalizeTestPath)
  }

  return process.argv.filter((entry) => entry.endsWith('.test.ts')).map(normalizeTestPath)
}

function getTestNamePattern() {
  for (let i = 0; i < process.argv.length; i++) {
    const arg = process.argv[i]

    if (arg === '-t' || arg === '--testNamePattern') {
      return process.argv[i + 1] || ''
    }

    if (arg.startsWith('--testNamePattern=')) {
      return arg.slice('--testNamePattern='.length)
    }
  }

  return ''
}

function testNamePatternMatchesFixture(testNamePattern, fixture) {
  const fixtureName = basename(fixture.testFile, '.test.ts')

  try {
    return new RegExp(testNamePattern, 'i').test(fixtureName)
  } catch {
    return fixtureName.toLowerCase().includes(testNamePattern.toLowerCase())
  }
}

function getCompilerFixturesForSelectedTests() {
  const selectedTestFiles = getSelectedTestFiles()

  if (selectedTestFiles.length > 0) {
    return compilerFixtures.filter((fixture) => {
      const fixturePath = normalizeTestPath(fixture.testFile)
      const fixtureName = basename(fixturePath)

      return selectedTestFiles.some(
        (testFile) => testFile.endsWith(fixturePath) || basename(testFile) === fixtureName
      )
    })
  }

  const testNamePattern = getTestNamePattern()

  if (testNamePattern) {
    return compilerFixtures.filter((fixture) =>
      testNamePatternMatchesFixture(testNamePattern, fixture)
    )
  }

  return compilerFixtures
}

function verifyCheckedInFixture(root, generatedPath, nativePath) {
  // Metro loads the checked-in module. Verify fresh compiler output without replacing its source.
  const workspace = join(root, '../..')
  execFileSync(
    'bun',
    [
      'run',
      'format',
      '-c',
      join(workspace, '.oxfmtrc.jsonc'),
      '--threads=1',
      generatedPath,
    ],
    { cwd: workspace, stdio: 'pipe' }
  )
  const generated = readFileSync(generatedPath, 'utf8')
  const checkedIn = readFileSync(nativePath, 'utf8')
  const { transformSync } = require('@babel/core')
  for (const platform of ['ios', 'android']) {
    for (const isDev of [false, true]) {
      const options = {
        cwd: root,
        filename: nativePath,
        caller: { name: 'metro', platform, engine: 'hermes', isDev },
        comments: false,
        compact: true,
        sourceMaps: false,
      }
      if (
        transformSync(generated, options).code !== transformSync(checkedIn, options).code
      ) {
        throw new Error(
          `Compiled fixture differs from ${nativePath} on ${platform} (dev=${isDev})`
        )
      }
    }
  }
}

function markCompilerExtraction(outputPath) {
  // Metro can optimize the authored example too. Only mark the CLI's lowered
  // text host, after the compiler has also checked the optimization count.
  const source = readFileSync(outputPath, 'utf8')
  const compiled = source.replace(
    /(<__ThestralUIStableText\d+\s+testID="compiler-theme-name")/,
    '$1 accessibilityLabel="compiler-extracted"'
  )
  if (compiled === source) throw Error('CompilerExtraction theme label was not lowered')
  writeFileSync(outputPath, compiled)
}

function buildCompilerFixtures(selectedFixtures, root, directory, verify = false) {
  if (selectedFixtures.length === 0) {
    return
  }

  console.info(
    `Building ${selectedFixtures.length} compiler fixture${
      selectedFixtures.length === 1 ? '' : 's'
    } for Detox...`
  )

  for (const fixture of selectedFixtures) {
    const nativePath = join(root, fixture.nativeFile)
    const outputDir = mkdtempSync(join(directory, 'compiling-'))
    const outputPath = join(outputDir, basename(fixture.sourceFile))

    const args = [
      '../../code/core/cli/dist/index.cjs',
      'build',
      fixture.sourceFile,
      '--target',
      'native',
      '--output',
      outputDir,
      ...fixture.extraArgs,
    ]

    try {
      console.info(`Running: bun ${args.join(' ')}`)
      execFileSync('bun', args, {
        cwd: root,
        stdio: 'inherit',
        env: { ...process.env, ...fixture.env },
      })

      if (!existsSync(outputPath)) {
        throw new Error(
          `Expected compiler fixture was not generated: ${fixture.nativeFile}`
        )
      }
      if (verify && fixture.checkedIn) {
        verifyCheckedInFixture(root, outputPath, nativePath)
      } else {
        if (!fixture.checkedIn) markCompilerExtraction(outputPath)
        // Staging and destination share a filesystem. A reader always sees
        // one complete build even when two setups publish at the same time.
        renameSync(outputPath, join(directory, basename(nativePath)))
      }
    } finally {
      rmSync(outputDir, { recursive: true, force: true })
    }
  }
}

// Keep a single cache entry per checkout. Unlinking it on Jest teardown
// would invalidate other setups and Metro servers which outlive the tests.
function compilerFixtureDirectory(root = projectRoot) {
  const key = createHash('sha256').update(realpathSync(root)).digest('hex')
  const directory = join(realpathSync(tmpdir()), 'thestralui-compiler-' + key)
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  return directory
}

function metroCompilerFixtures(
  root,
  embedded = process.env.THESTRALUI_EMBEDDED_FIXTURES
) {
  const directory = embedded || compilerFixtureDirectory(root)
  if (!embedded) {
    // Native CI can prewarm the registry before Jest runs. Metro won't
    // revisit an existing source resolution when a new sibling is added.
    reclaimLegacyFixture(root)
    buildCompilerFixtures(
      compilerFixtures.filter((f) => !f.checkedIn),
      root,
      directory
    )
  }
  const useCases = join(root, 'src/usecases')
  const registry = join(useCases, 'index.native.ts')
  const requests = new Map(
    compilerFixtures.map((fixture) => [
      './' + basename(fixture.sourceFile, '.tsx'),
      fixture,
    ])
  )

  return {
    directory,
    resolveRequest(context, name, platform) {
      if (platform !== 'ios' && platform !== 'android') return
      const origin = context.originModulePath
      if (origin.startsWith(directory + sep)) {
        // Generated code keeps the original module's relative imports.
        return context.resolveRequest(
          { ...context, originModulePath: join(useCases, basename(origin)) },
          name,
          platform
        )
      }
      if (origin !== registry) return
      const fixture = requests.get(name)
      if (!fixture || (!embedded && fixture.checkedIn)) return
      return context.resolveRequest(
        context,
        join(directory, basename(fixture.nativeFile)),
        platform
      )
    },
  }
}

function reclaimLegacyFixture(root) {
  const dir = join(root, 'src/usecases')
  if (existsSync(join(dir, '.thestralui-native-cross-platform-fixture-backup'))) return
  const legacy = join(dir, 'CompilerExtraction.native.tsx')
  // Older setups left the generated module in the source tree. Never remove
  // symlinks, unrecognised files or a replacement installed during the check.
  const before = lstatSync(legacy, { throwIfNoEntry: false })
  if (!before?.isFile()) return
  try {
    const source = readFileSync(legacy, 'utf8')
    if (
      !/^function __ThestralUINativeStyle\d+\(/m.test(source) ||
      !/^export function CompilerExtraction\(/m.test(source)
    )
      return
    const current = lstatSync(legacy)
    if (before.dev === current.dev && before.ino === current.ino)
      rmSync(legacy, { force: true })
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
}

function buildCompilerFixturesForSelectedTests(root = projectRoot) {
  const selected = getCompilerFixturesForSelectedTests()
  if (!selected.length) return
  // An existing Metro server may be reused after the inputs have changed.
  reclaimLegacyFixture(root)
  buildCompilerFixtures(selected, root, compilerFixtureDirectory(root), true)
}

function withEmbeddedCompilerFixturesSync(
  build,
  root = projectRoot,
  generate = buildCompilerFixtures
) {
  const directory = mkdtempSync(join(realpathSync(tmpdir()), 'thestralui-embedded-'))
  try {
    generate(compilerFixtures, root, directory)
    return build({ THESTRALUI_EMBEDDED_FIXTURES: directory })
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}

module.exports = {
  buildCompilerFixturesForSelectedTests,
  metroCompilerFixtures,
  withEmbeddedCompilerFixturesSync,
}
