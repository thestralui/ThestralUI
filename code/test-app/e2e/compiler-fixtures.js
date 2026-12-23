const { execFileSync } = require('node:child_process')
const {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
} = require('node:fs')
const { tmpdir } = require('node:os')
const { basename, join, normalize } = require('node:path')

const compilerFixtures = [
  {
    testFile: 'e2e/CompilerExtraction.test.ts',
    sourceFile: 'src/usecases/CompilerExtraction.tsx',
    nativeFile: 'src/usecases/CompilerExtraction.native.tsx',
    // calibrated to plan.stats.flattened — the old 18 counted _withStableStyle
    // wrapper strings, which the plan-based counter replaced
    extraArgs: ['--expect-optimizations', '8'],
  },
  {
    testFile: 'e2e/CompilerTernaryActive.test.ts',
    sourceFile: 'src/usecases/CompilerTernaryActive.tsx',
    nativeFile: 'src/usecases/CompilerTernaryActive.native.tsx',
    checkedIn: true,
    extraArgs: [],
  },
  {
    testFile: 'e2e/NativeRegistryCorrectness.test.ts',
    sourceFile: 'src/usecases/NativeRegistryCorrectnessCase.tsx',
    nativeFile: 'src/usecases/NativeRegistryCorrectnessCase.native.tsx',
    checkedIn: true,
    extraArgs: [],
    env: { THESTRALUI_NATIVE_FAST_PATH: '1' },
  },
]

const projectRoot = join(__dirname, '..')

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

function buildCompilerFixtures(
  selectedFixtures,
  root = projectRoot,
  preserveCheckedIn = false
) {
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
    const outputDir = mkdtempSync(join(tmpdir(), 'thestralui-detox-compiler-'))
    const outputPath = join(outputDir, basename(fixture.sourceFile))

    const args = [
      '../core/cli/dist/index.cjs',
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
      if (preserveCheckedIn && fixture.checkedIn)
        verifyCheckedInFixture(root, outputPath, nativePath)
      else renameSync(outputPath, nativePath)
    } finally {
      rmSync(outputDir, { recursive: true, force: true })
    }
  }
}

function buildCompilerFixturesForSelectedTests() {
  buildCompilerFixtures(getCompilerFixturesForSelectedTests(), projectRoot, true)
}

function withEmbeddedCompilerFixturesSync(
  build,
  root = projectRoot,
  generate = buildCompilerFixtures
) {
  const backup = join(
    root,
    'src/usecases/.thestralui-native-cross-platform-fixture-backup'
  )
  const paths = compilerFixtures.map(({ nativeFile }) => [
    join(root, nativeFile),
    join(backup, basename(nativeFile)),
  ])
  // One release bundle at a time may replace these shared source paths.
  mkdirSync(backup)
  try {
    for (const [path, saved] of paths) if (existsSync(path)) copyFileSync(path, saved)
  } catch (error) {
    rmSync(backup, { recursive: true, force: true })
    throw error
  }
  try {
    generate(compilerFixtures, root)
    return build()
  } finally {
    for (const [path, saved] of paths) {
      if (existsSync(saved)) renameSync(saved, path)
      else rmSync(path, { force: true })
    }
    rmSync(backup, { recursive: true })
  }
}

module.exports = {
  buildCompilerFixturesForSelectedTests,
  withEmbeddedCompilerFixturesSync,
}
