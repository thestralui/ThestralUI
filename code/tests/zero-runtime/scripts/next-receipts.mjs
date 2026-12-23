// Records the Phase 1 zero-runtime receipts for the Next/webpack integration.
//
// The control pages live outside `pages/` so they are not part of the normal
// build; each control copies exactly one of them in, builds, and removes it.
import { createReceiptProject } from './receipt-project.mjs'
import { runReceiptCommand } from '../../../../scripts/lib/run-receipt-command.mjs'
import { randomBytes } from 'node:crypto'
import { copyFileSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import path from 'node:path'
import { hashZeroIdentity } from '@thestralui/static'
import { assertMultiFileRules } from './multiFileRules.mjs'

const { root, revision, publish } = createReceiptProject()
const zeroDir = path.join(root, '.thestralui/zero')
// Next includes this key in webpack's cache version and regenerates it in containers.
const serverActionsKey =
  process.env.NEXT_SERVER_ACTIONS_ENCRYPTION_KEY || randomBytes(32).toString('base64')

function build(env = {}) {
  return runReceiptCommand('npx', ['next', 'build', '--webpack'], {
    cwd: root,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      NEXT_TELEMETRY_DISABLED: '1',
      NEXT_SERVER_ACTIONS_ENCRYPTION_KEY: serverActionsKey,
      ...env,
    },
  })
}

// The zero tier's pages carry the `zero.tsx` extension, so a control page must
// too or `pageExtensions` leaves it out of the build entirely.

async function buildWithControlPage(fixture, pageName, env) {
  const target = path.join(root, 'pages', pageName)
  copyFileSync(path.join(root, 'fixtures', fixture), target)
  try {
    return await build(env)
  } finally {
    rmSync(target, { force: true })
  }
}

const read = (file) => JSON.parse(readFileSync(path.join(zeroDir, file), 'utf8'))
const receipts = { ...revision }

// 1. the zero build
const zero = await build()
if (!zero.ok) throw new Error(`zero build failed:\n${zero.output}`)
const zeroGraph = read('next-zero.graph.json')
const zeroIdentity = read('next-zero.bridges.json')
receipts.zero = {
  built: true,
  forbidden: zeroGraph.forbidden,
  thestraluiModules: zeroGraph.thestraluiModules,
  moduleCount: zeroGraph.moduleCount,
  cssGzip: zeroGraph.gzip,
  identity: zeroIdentity.identity,
  bridges: zeroIdentity.bridges,
}
if (zeroGraph.forbidden.length) throw new Error('zero build shipped forbidden modules')

// the deterministic server placeholder, read straight out of the prerendered HTML
const html = readFileSync(path.join(root, '.next/server/pages/index.html'), 'utf8')
const bridgeId = Object.values(zeroIdentity.bridges)[0][0].id
receipts.serverHtml = {
  placeholder: html.includes(
    `<div data-thestralui-island="SheetIsland" data-thestralui-bridge="${bridgeId}"></div>`
  ),
  noIslandRuntimeMarkup: !html.includes('is_SheetContainer'),
  // 99fba89f0c moved inline values from Theme to ThemeUpdate, so the authored
  // nodes remain distinct: outer theme classes, inner inline-value class
  loweredZeroMarkup: html.includes(
    `class="t_sub_theme t_dark is_Theme" style="color:var(--color);display:contents"><span class="is_Theme ${Object.values(zeroIdentity.bridges)[0][0].layers[0].inlineClassName}" style="display:contents"`
  ),
  // a nested static Theme composed against the scheme above it at build time
  loweredNestedTheme: html.includes(
    'class="t_sub_theme t_level2 t_dark_level2 is_Theme"'
  ),
}
for (const [key, value] of Object.entries(receipts.serverHtml)) {
  if (!value) throw new Error(`server HTML assertion ${key} failed`)
}

// 2. the negative control: the same graph check must fail
const negative = await buildWithControlPage(
  'next-negative-control.tsx',
  'negative-control.zero.tsx'
)
const negativeGraph = read('next-zero.graph.json')
receipts.negativeControl = {
  buildFailed: !negative.ok,
  forbidden: negativeGraph.forbidden,
  failureContainsChain: negative.output.includes('opaqueDesignState'),
}
if (negative.ok) {
  throw new Error('the negative control built successfully; the graph check cannot fail')
}
if (!negativeGraph.forbidden.length) {
  throw new Error('the negative control reported no forbidden module')
}

// 2b. a live design-state read the compiler CAN see
const live = await buildWithControlPage(
  'next-live-reference.tsx',
  'live-reference.zero.tsx'
)
receipts.liveReferenceControl = {
  buildFailed: !live.ok,
  reportedByCompiler: live.output.includes('Rule 7 zero/design-state-read'),
  namedTheBinding: live.output.includes(
    'Zero-runtime rule 7: getTokens reads ThestralUI design state in JavaScript.'
  ),
}
if (live.ok) throw new Error('a live ThestralUI reference built successfully')
if (!receipts.liveReferenceControl.reportedByCompiler) {
  throw new Error('a live ThestralUI reference was not reported by the compiler gate')
}
if (!receipts.liveReferenceControl.namedTheBinding) {
  throw new Error('the live-reference control did not name the design-state API it read')
}

// 2c. every violating site in every module of the entry graph, collected before
// failing, in one deterministic order. Webpack's own module cache and its
// concatenated modules both hide sites from a walk that reads only the top
// level, so this asserts the whole list rather than that something failed.
const multi = await buildWithControlPage('next-rule-multi.tsx', 'rule-multi.zero.tsx')
const multiViolations = read('next-zero.violations.json')
receipts.multiFileAggregation = {
  buildFailed: !multi.ok,
  mode: multiViolations.mode,
  violations: multiViolations.violations.map((violation) => ({
    file: violation.file,
    line: violation.line,
    column: violation.column,
    rule: violation.rule,
    code: violation.code,
  })),
}
if (multi.ok) throw new Error('the multi-file rule fixture built successfully')
assertMultiFileRules('next', multiViolations.violations)

// 2d. report mode. The same control page, every analysis run, and the build
// exits successfully: an integration whose preview quietly reported less than
// its enforcing build would send an author to fix a list that is not the list.
const multiReport = await buildWithControlPage(
  'next-rule-multi.tsx',
  'rule-multi.report.tsx',
  { THESTRALUI_ZERO_FIXTURE: 'report' }
)
// both modes write the same hardcoded receipt name, so the report build
// overwrites the enforce one on disk. `multiViolations` was read before it ran,
// which is what makes the comparison below a comparison at all.
const multiReportViolations = read('next-zero.violations.json')
// the read above only means anything if the report build wrote it. on the
// shared filename a report build that never reached analysis leaves the
// enforce file in place, and every assertion below then passes against the
// enforce build's own output.
if (multiReportViolations.mode !== 'report') {
  throw new Error(
    `next report receipt is not the report build's: mode is ${multiReportViolations.mode}`
  )
}
receipts.reportMode = {
  exitedSuccessfully: multiReport.ok,
  enforceMode: multiViolations.mode,
  reportMode: multiReportViolations.mode,
  sameViolations:
    JSON.stringify(multiViolations.violations.map(({ file, ...rest }) => rest)) ===
    JSON.stringify(multiReportViolations.violations.map(({ file, ...rest }) => rest)),
}
if (!multiReport.ok) {
  throw new Error(`report mode did not exit successfully:\n${multiReport.output}`)
}
assertMultiFileRules('next report', multiReportViolations.violations)
if (!receipts.reportMode.sameViolations) {
  throw new Error('report mode emitted a different violation list than enforce mode')
}

// 3. an illegal static import of a declared island
const illegal = await buildWithControlPage(
  'next-illegal-static.tsx',
  'illegal-static.zero.tsx'
)
receipts.illegalStaticImport = {
  buildFailed: !illegal.ok,
  message: illegal.output.includes('zero/static-island-import'),
  reportedRule8: illegal.output.includes('Rule 8 zero/static-island-import'),
  remediationIsTheLoader: illegal.output.includes(
    'Import the generated island loader instead'
  ),
}
if (illegal.ok) throw new Error('a static island import built successfully')
if (!receipts.illegalStaticImport.message) {
  throw new Error('the illegal static import did not report the zero-runtime rule')
}
if (!receipts.illegalStaticImport.reportedRule8) {
  throw new Error('the illegal island import control did not report rule 8')
}
if (!receipts.illegalStaticImport.remediationIsTheLoader) {
  throw new Error('the illegal island import control did not print rule 8 remediation')
}

// 4. cache identity: end-to-end for island atomic CSS, then per tuple member
const islandFile = path.join(root, 'src/islands/SheetIsland.tsx')
const original = readFileSync(islandFile, 'utf8')
let perturbedIdentity
try {
  writeFileSync(islandFile, original.replace('width={137}', 'width={141}'))
  const perturbed = await build()
  if (!perturbed.ok) throw new Error(`perturbed zero build failed:\n${perturbed.output}`)
  perturbedIdentity = read('next-zero.bridges.json')
} finally {
  writeFileSync(islandFile, original)
}
const restored = await build()
if (!restored.ok) throw new Error(`restore build failed:\n${restored.output}`)

const base = zeroIdentity.identityInputs
const perturbations = {
  runtimeLiteral: { ...base, runtimeLiteral: 'full' },
  target: { ...base, target: 'native' },
  configGeneration: { ...base, configGeneration: `${base.configGeneration}x` },
  cssHash: { ...base, cssHash: `${base.cssHash}x` },
  compilerVersion: { ...base, compilerVersion: `${base.compilerVersion}x` },
  islandEntries: { ...base, islandEntries: [] },
  bridgeManifestHash: { ...base, bridgeManifestHash: `${base.bridgeManifestHash}x` },
  islandOutputHashes: { ...base, islandOutputHashes: {} },
}
const baseHash = hashZeroIdentity(base)
receipts.cacheIdentity = {
  baseHash,
  matchesBuild: baseHash === zeroIdentity.identity,
  islandStyleChangeInvalidates: perturbedIdentity.identity !== zeroIdentity.identity,
  perTupleMember: Object.fromEntries(
    Object.entries(perturbations).map(([member, inputs]) => [
      member,
      hashZeroIdentity(inputs) !== baseHash,
    ])
  ),
}
for (const [member, invalidates] of Object.entries(
  receipts.cacheIdentity.perTupleMember
)) {
  if (!invalidates)
    throw new Error(`identity member ${member} did not invalidate the cache`)
}
if (!receipts.cacheIdentity.islandStyleChangeInvalidates) {
  throw new Error('an island atomic CSS change did not change the artifact identity')
}
if (!receipts.cacheIdentity.matchesBuild) {
  throw new Error('the recorded identity does not match its own inputs')
}

// 5. the warm-cache path: a cold build runs every loader, a warm build reuses
// webpack's cached modules AND still emits the identical artifact. Both halves
// matter. Identity stability alone would pass on a build that ran every loader
// anyway; module reuse alone is the exact divergence Phase 1 found, where a warm
// build emitted an artifact missing every rule its loaders never collected while
// still deriving THESTRALUI_DID_OUTPUT_CSS from it.
rmSync(path.join(root, '.next'), { recursive: true, force: true })
const cold = await build()
if (!cold.ok) throw new Error(`cold rebuild failed:\n${cold.output}`)
const coldGraph = read('next-zero.graph.json')
const coldIdentity = read('next-zero.bridges.json')
const coldCSS = readFileSync(
  path.join(root, '.thestralui/zero/thestralui-zero.css'),
  'utf8'
)

const warm = await build()
if (!warm.ok) throw new Error(`warm rebuild failed:\n${warm.output}`)
const warmGraph = read('next-zero.graph.json')
const warmIdentity = read('next-zero.bridges.json')

receipts.warmCacheRebuild = {
  coldBuildRanEveryLoader: coldGraph.plansRestoredFromCache === false,
  warmBuildReusedModules: warmGraph.plansRestoredFromCache === true,
  identityStable: warmIdentity.identity === coldIdentity.identity,
  bridgesStable:
    JSON.stringify(warmIdentity.bridges) === JSON.stringify(coldIdentity.bridges),
  artifactBytesStable:
    readFileSync(path.join(root, '.thestralui/zero/thestralui-zero.css'), 'utf8') ===
    coldCSS,
  artifactCarriesIslandRule: coldCSS.includes('width:137px'),
  artifactCarriesZeroRule: coldCSS.includes('.is_View'),
}
if (!receipts.warmCacheRebuild.coldBuildRanEveryLoader) {
  throw new Error('the cold build reported reused modules, so the receipt cannot fail')
}
if (!receipts.warmCacheRebuild.warmBuildReusedModules) {
  throw new Error('the warm rebuild ran every loader, so the warm path proves nothing')
}
if (!receipts.warmCacheRebuild.artifactCarriesIslandRule) {
  throw new Error('the cold artifact has no island rule, so stability proves nothing')
}
if (
  !receipts.warmCacheRebuild.identityStable ||
  !receipts.warmCacheRebuild.bridgesStable ||
  !receipts.warmCacheRebuild.artifactBytesStable
) {
  throw new Error('a warm-cache rebuild changed the artifact')
}

// 6. the compiled-global-CSS tier: the derived flag's measured effect, and the
// three ways the artifact and the stripping fact can diverge. Each control must
// fail, and each must fail for its own reason.
const clientChunkBytes = (distDir) => {
  const chunks = path.join(root, distDir, 'static/chunks')
  const files = []
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.name.endsWith('.js')) files.push(full)
    }
  }
  walk(chunks)
  files.sort()
  let raw = 0
  let gzip = 0
  let isView = 0
  let root_ = 0
  for (const file of files) {
    const buffer = readFileSync(file)
    raw += buffer.length
    gzip += gzipSync(buffer, { level: 9 }).length
    const text = buffer.toString('utf8')
    isView += text.split('is_View').length - 1
    root_ += text.split(':root').length - 1
  }
  return { raw, gzip, isView, rootRules: root_ }
}

const globalBuild = await build({ THESTRALUI_ZERO_FIXTURE: 'global' })
if (!globalBuild.ok) {
  throw new Error(`compiled-global-css build failed:\n${globalBuild.output}`)
}
const derived = clientChunkBytes('.next-global')

// the same source, same entry and same imported artifact on the ordinary tier:
// mutates-themes declares runtime theme mutation, so the claim is refused
const ordinaryBuild = await build({
  THESTRALUI_ZERO_FIXTURE: 'global',
  THESTRALUI_DOES_SSR_CSS: 'mutates-themes',
})
if (!ordinaryBuild.ok) {
  throw new Error(`ordinary-tier build failed:\n${ordinaryBuild.output}`)
}
const ordinary = clientChunkBytes('.next-global')

const artifactControls = {}
for (const [name, fixture] of [
  ['unimported', 'global-unimported'],
  ['missing', 'global-missing'],
  ['stale', 'global-stale'],
]) {
  const result = await build({ THESTRALUI_ZERO_FIXTURE: fixture })
  artifactControls[name] = {
    buildFailed: !result.ok,
    reportedItsOwnReason: result.output.includes(
      name === 'unimported'
        ? 'the entry graph never loads it'
        : name === 'missing'
          ? 'does not exist'
          : 'is stale'
    ),
  }
  if (result.ok) throw new Error(`the ${name} artifact control built successfully`)
  if (!artifactControls[name].reportedItsOwnReason) {
    throw new Error(
      `the ${name} artifact control did not report its own diagnostic:\n${result.output}`
    )
  }
}
// leave the tier's own build output in the state the browser assertions read
const globalRestore = await build({ THESTRALUI_ZERO_FIXTURE: 'global' })
if (!globalRestore.ok) {
  throw new Error(`compiled-global-css restore failed:\n${globalRestore.output}`)
}

receipts.compiledGlobalCSS = {
  ordinaryTier: ordinary,
  flagDerived: derived,
  gzipRemoved: ordinary.gzip - derived.gzip,
  designSystemRulesRemovedFromJS: ordinary.isView - derived.isView,
  rootBlocksRemovedFromJS: ordinary.rootRules - derived.rootRules,
  artifactControls,
}
if (receipts.compiledGlobalCSS.gzipRemoved <= 0) {
  throw new Error('deriving THESTRALUI_DID_OUTPUT_CSS removed no JavaScript')
}

writeFileSync(
  path.join(zeroDir, 'next-receipts.json'),
  `${JSON.stringify(receipts, null, 2)}\n`
)
publish('.next', 'public')
console.info(JSON.stringify(receipts, null, 2))
