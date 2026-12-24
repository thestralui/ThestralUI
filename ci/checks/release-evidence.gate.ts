import { readFile } from 'node:fs/promises'
import type { Gate } from './run'

const template = '.github/PULL_REQUEST_TEMPLATE/release.md'
const checks = [
  'Physical iOS VoiceOver',
  'Physical Android TalkBack',
  'Independent review',
  'Native performance comparison',
]

export function evidenceFindings(
  body: string,
  revision?: { commit: string; tree: string }
) {
  const issues: string[] = []
  const lines = body.split(/\r?\n/).map((line) => line.trim())
  for (const key of ['commit', 'tree'] as const) {
    const fields = lines.filter((line) => line.toLowerCase().startsWith(key + ': '))
    const value = fields[0]?.slice(key.length + 2)
    if (
      fields.length !== 1 ||
      (revision ? value !== revision[key] || !/^[a-f\d]{40}$/.test(value) : !value)
    )
      issues.push(`Invalid release ${key}`)
  }
  const testers: string[] = []
  for (const name of checks) {
    const rows = lines.filter(
      (line) => /^- \[[ xX]\] /.test(line) && line.slice(6).split('|')[0]?.trim() === name
    )
    const fields =
      rows[0]
        ?.split('|')
        .slice(1)
        .map((field) => field.trim()) ?? []
    if (rows.length !== 1 || fields.length !== 5 || fields.some((field) => !field)) {
      issues.push(`Missing or malformed ${name} row`)
      continue
    }
    if (revision) {
      const [, , tester, date, url] = fields
      const parsed = Date.parse(date!)
      if (
        !/^- \[[xX]\]/.test(rows[0]!) ||
        fields.some((field) => /[<>]|^(?:todo|tbd|n\/a|pending)$/i.test(field)) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date!) ||
        !Number.isFinite(parsed) ||
        new Date(parsed).toISOString().slice(0, 10) !== date ||
        parsed > Date.now() ||
        !/^https:\/\/[^\s/]+\/\S+/.test(url!)
      )
        issues.push(`Incomplete ${name} evidence`)
      testers.push(tester!.toLowerCase())
    }
  }
  if (
    revision &&
    testers.length === 4 &&
    testers.some((tester, index) => index !== 2 && tester === testers[2])
  )
    issues.push('Independent reviewer also performed a recorded test')
  return issues
}

export default {
  name: 'release-evidence',
  description:
    'Require a complete release evidence template and validate signed-off evidence before stable publish.',
  async run() {
    const issues = evidenceFindings(await readFile(template, 'utf8'))
    return {
      violations: issues.map((snippet) => ({
        rule: 'release-evidence',
        path: template,
        snippet,
      })),
      notes: ['Stable publish requires the completed checklist for its tested tree.'],
    }
  },
} satisfies Gate

if (import.meta.main) {
  const [file, commit, tree] = process.argv.slice(2)
  if (!file || !commit || !tree)
    throw Error('Expected evidence file, tested commit and merged Git tree')
  const issues = evidenceFindings(await readFile(file, 'utf8'), { commit, tree })
  if (issues.length) throw Error(issues.join('\n'))
  console.log(`Release evidence commit=${commit} tree=${tree}`)
}
