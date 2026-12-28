/// <reference types="bun" />

import { readFile } from 'node:fs/promises'
import path from 'node:path'

import type { FrontendClassPlanEntry } from '@thestralui/core/internal-runtime'
import { __unstable__loadDesignSystem } from 'tailwindcss'

import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI } from '@thestralui/web'
import { resolveTailwindCandidate } from '../src/candidate'
import { createNativeCoverageCheck } from './native-coverage'

// A JavaScript compatibility alias once left the audit without a typed sink.
type Assert<T extends true> = T
export type AuditEntryContract = [
  Assert<readonly ['opacity', number] extends FrontendClassPlanEntry ? true : false>,
  Assert<[false, number] extends FrontendClassPlanEntry ? false : true>,
]

type FamilyAudit = {
  total: number
  owned: number
  nativeReady: number
  unsafeOwned: number
  ownedCandidates: string[]
  unownedExamples: string[]
  unsafeExamples: string[]
}

type TargetAudit = {
  preCompositionFlags: number
  registrySize: number
  owned: number
  nativeReady: number
  unsafeOwned: number
  families: Record<string, FamilyAudit>
}

const repositoryRoot = path.resolve(import.meta.dir, '../../../..')
const themePath = path.join(repositoryRoot, 'node_modules/tailwindcss/theme.css')
const reportPath = path.join(
  repositoryRoot,
  'tests/conformance/tailwind/coverage-audit.md'
)

async function auditTarget(): Promise<TargetAudit> {
  const theme = await readFile(themePath, 'utf8')
  const designSystem = await __unstable__loadDesignSystem(
    `${theme}\n@tailwind utilities;`
  )
  const config = createThestralUI(defaultConfig)
  const check = createNativeCoverageCheck(config, target === 'native')
  let preCompositionFlags = 0
  const families: Record<string, FamilyAudit> = {}
  let owned = 0
  let nativeReady = 0
  let unsafeOwned = 0

  for (const [candidate] of designSystem.getClassList()) {
    const parsed = designSystem.parseCandidate(candidate)[0]
    const family =
      parsed?.kind === 'arbitrary'
        ? `[${parsed.property}]`
        : parsed?.root || '(unclassified)'
    const audit = (families[family] ||= {
      total: 0,
      owned: 0,
      nativeReady: 0,
      unsafeOwned: 0,
      ownedCandidates: [],
      unownedExamples: [],
      unsafeExamples: [],
    })
    audit.total++

    const entries: FrontendClassPlanEntry[] = []
    const preserveRaw = resolveTailwindCandidate(candidate, config, (entry) => {
      entries.push(entry)
    })
    if (preserveRaw !== false) {
      if (audit.unownedExamples.length < 3) audit.unownedExamples.push(candidate)
      continue
    }

    audit.owned++
    audit.ownedCandidates.push(candidate)
    owned++
    const { raw, invalid: unsupported } = check(candidate, entries)
    if (raw.length) preCompositionFlags++
    if (unsupported !== undefined) {
      audit.unsafeOwned++
      unsafeOwned++
      if (audit.unsafeExamples.length < 3) {
        audit.unsafeExamples.push(`${candidate} → ${unsupported}`)
      }
      continue
    }
    audit.nativeReady++
    nativeReady++
  }

  return {
    preCompositionFlags,
    registrySize: designSystem.getClassList().length,
    owned,
    nativeReady,
    unsafeOwned,
    families,
  }
}

async function runWorker(target: 'web' | 'native'): Promise<TargetAudit> {
  const child = Bun.spawn([process.execPath, import.meta.path, `--target=${target}`], {
    cwd: import.meta.dir,
    env: { ...globalThis.process.env, THESTRALUI_TARGET: target },
    stdout: 'pipe',
    stderr: 'inherit',
  })
  const output = await new Response(child.stdout).text()
  const exitCode = await child.exited
  if (exitCode !== 0) throw new Error(`${target} coverage worker exited ${exitCode}`)
  return JSON.parse(output.trim().split('\n').at(-1)!)
}

async function writeReport(web: TargetAudit, native: TargetAudit) {
  if (web.registrySize !== native.registrySize) {
    throw new Error('Tailwind registry changed between target audits')
  }
  const familyNames = [
    ...new Set([...Object.keys(web.families), ...Object.keys(native.families)]),
  ].sort((a, b) => a.localeCompare(b))
  const completeFamilies = familyNames.filter(
    (family) => web.families[family].owned === web.families[family].total
  ).length
  const partialFamilies = familyNames.filter((family) => {
    const audit = web.families[family]
    return audit.owned > 0 && audit.owned < audit.total
  }).length
  const missingFamilies = familyNames.filter(
    (family) => web.families[family].owned === 0
  ).length
  let gated = 0
  let nativeOnly = 0
  for (const family of familyNames) {
    const webOwned = new Set(web.families[family].ownedCandidates)
    const nativeOwned = new Set(native.families[family].ownedCandidates)
    gated += [...webOwned].filter((candidate) => !nativeOwned.has(candidate)).length
    nativeOnly += [...nativeOwned].filter((candidate) => !webOwned.has(candidate)).length
  }

  const lines = [
    '# Tailwind utility coverage audit',
    '',
    '> Generated by `bun run audit:coverage` in `code/core/tailwind`. Do not hand-edit.',
    '',
    'This audit derives its surface from Tailwind CSS 4.3.0 `getClassList()` with the',
    "installed default theme. It sends every candidate through ThestralUI Tailwind's real",
    'frontend resolver once for web and once for native. “Web-owned” candidates become',
    'ThestralUI atomics; unowned candidates remain available to the official Tailwind engine.',
    '“Native-ready” candidates are both claimed on native and restricted to properties in',
    "ThestralUI's native runtime allowlist. The audit records pre-composition flags, requires",
    'each internal contribution to be read by the composer, and checks standalone and paired',
    'outputs. The native runtime tests verify the values that reach the host.',
    '',
    '## Snapshot',
    '',
    '| Metric | Count |',
    '| --- | ---: |',
    `| Tailwind default-theme candidates | ${web.registrySize.toLocaleString('en-US')} |`,
    `| ThestralUI-owned candidates on web | ${web.owned.toLocaleString('en-US')} |`,
    `| Official-engine web fallback | ${(web.registrySize - web.owned).toLocaleString('en-US')} |`,
    `| Native-ready owned candidates | ${native.nativeReady.toLocaleString('en-US')} |`,
    `| Explicitly web-only / native-gated candidates | ${gated.toLocaleString('en-US')} |`,
    `| Native-only lowerings | ${nativeOnly.toLocaleString('en-US')} |`,
    `| Candidates flagged before composition | ${native.preCompositionFlags.toLocaleString('en-US')} |`,
    `| Unsafe native-owned candidates | ${native.unsafeOwned.toLocaleString('en-US')} |`,
    `| Complete / partial / missing web families | ${completeFamilies} / ${partialFamilies} / ${missingFamilies} |`,
    '',
    'Web coverage is the full registry: ThestralUI-owned candidates use the shared style runtime',
    'and every remainder stays in `className` for the official engine. Native intentionally',
    'drops the remainder with a development warning. A nonzero unsafe count is an action item:',
    'the candidate needs a native lowering or an explicit target gate.',
    '',
    '## Family matrix',
    '',
    '| Tailwind family | Registry | Web-owned | Native-ready | Native-gated | Unsafe native | Gap examples |',
    '| --- | ---: | ---: | ---: | ---: | ---: | --- |',
  ]

  for (const family of familyNames) {
    const webAudit = web.families[family]
    const nativeAudit = native.families[family]
    const nativeOwned = new Set(nativeAudit.ownedCandidates)
    const gatedCandidates = webAudit.ownedCandidates.filter(
      (candidate) => !nativeOwned.has(candidate)
    )
    const examples = [
      ...nativeAudit.unsafeExamples,
      ...gatedCandidates.slice(0, 3).map((candidate) => `${candidate} (web-only)`),
      ...webAudit.unownedExamples,
    ]
      .slice(0, 3)
      .map((value) => `\`${value.replaceAll('|', '\\|')}\``)
      .join(', ')
    lines.push(
      `| \`${family.replaceAll('|', '\\|')}\` | ${webAudit.total} | ${webAudit.owned} | ${nativeAudit.nativeReady} | ${gatedCandidates.length} | ${nativeAudit.unsafeOwned} | ${examples} |`
    )
  }

  await Bun.write(reportPath, `${lines.join('\n')}\n`)
  console.log(
    `Tailwind ${web.registrySize}: ${web.owned} web-owned, ${native.nativeReady} native-ready, ${gated} gated, ${nativeOnly} native-only, ${native.unsafeOwned} unsafe; wrote ${path.relative(repositoryRoot, reportPath)}`
  )
}

const target = process.argv.find((argument) => argument.startsWith('--target='))?.slice(9)
if (target) {
  console.log(JSON.stringify(await auditTarget()))
} else {
  const [web, native] = await Promise.all([runWorker('web'), runWorker('native')])
  await writeReport(web, native)
}
