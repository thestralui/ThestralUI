import { readFile } from 'node:fs/promises'
import { parse } from 'yaml'
import type { Violation } from '../lib/exceptions'
import type { Gate } from './run'

type Step = { uses?: string; with?: Record<string, unknown> }
type Job = Step & { permissions?: unknown; steps?: Step[] }

// Only these jobs operate on GitHub resources beyond reading the checkout.
const grants: Record<string, readonly string[]> = {
  'cie-block.yml/sign': ['id-token:write'],
  'release-changelog.yml/tagged-release': ['contents:write'],
  'release-lsp-binaries.yml/publish': ['packages:write'],
  'ci-registry-integrity.yml/generate': ['packages:read'],
  'ci-registry-integrity.yml/web': ['packages:read'],
  'ci-registry-integrity.yml/expo': ['packages:read'],
  'release-packages.yml/beta': ['actions:read', 'packages:write'],
  'release-packages.yml/beta_lsp': ['actions:write'],
  'release-packages.yml/prepare_stable': ['contents:write', 'packages:read'],
  'release-packages.yml/verify_stable_evidence': ['pull-requests:read'],
  'release-packages.yml/publish_stable': ['contents:write', 'packages:write'],
  'release-packages.yml/publish_canary': ['packages:write'],
  'site.yml/site': ['actions:read'],
  'site.yml/comment-preview': ['pull-requests:write'],
}

export default {
  name: 'workflow-hardening',
  description: 'Check action pins, checkout credentials and job-scoped token grants.',
  async run() {
    const workflows = Array.from(
      new Bun.Glob('*.{yml,yaml}').scanSync('.github/workflows')
    ).sort()
    if (!workflows.length) throw Error('No GitHub workflows found')
    const violations: Violation[] = []
    const actions = new Set<string>()
    let uses = 0
    function checkStep(path: string, job: string, step: Step) {
      const action = step.uses
      if (action === undefined) return
      uses++
      if (typeof action !== 'string') throw Error(`Invalid uses in ${path} ${job}`)
      if (action.startsWith('./')) {
        if (action.includes('..') || action.includes('\\'))
          throw Error(`Invalid local action ${action}`)
        if (!action.startsWith('./.github/workflows/')) actions.add(action.slice(2))
        return
      }
      if (
        !/^[\w.-]+\/[\w./-]+@[a-f\d]{40}$/i.test(action) &&
        !/^docker:\/\/[^@]+@sha256:[a-f\d]{64}$/i.test(action)
      ) {
        violations.push({ path, rule: 'action-pin', snippet: `${job} ${action}` })
      }
      if (
        /^actions\/checkout@/i.test(action) &&
        step.with?.['persist-credentials'] !== false &&
        step.with?.['persist-credentials'] !== 'false'
      ) {
        violations.push({
          path,
          rule: 'checkout-credentials',
          snippet: `${job} ${action}`,
        })
      }
    }
    function checkPermissions(
      path: string,
      job: string,
      policy: unknown,
      allowed: readonly string[] = []
    ) {
      if (policy === null || typeof policy !== 'object' || Array.isArray(policy)) {
        violations.push({
          path,
          rule: 'token-permissions',
          snippet: `${job} requires an explicit permissions map`,
        })
        return
      }
      for (const [scope, level] of Object.entries(policy)) {
        const permission = `${scope}:${level}`
        if (
          level !== 'none' &&
          permission !== 'contents:read' &&
          !allowed.includes(permission)
        ) {
          violations.push({
            path,
            rule: 'token-permissions',
            snippet: `${job} ${permission}`,
          })
        }
      }
    }
    for (const file of workflows) {
      const path = '.github/workflows/' + file
      const workflow = parse(await readFile(path, 'utf8')) as {
        permissions?: unknown
        jobs: Record<string, Job>
      }
      checkPermissions(path, 'workflow', workflow.permissions)
      for (const [id, job] of Object.entries(workflow.jobs)) {
        if (job.permissions !== undefined)
          checkPermissions(path, id, job.permissions, grants[file + '/' + id])
        checkStep(path, id, job)
        for (const step of job.steps ?? []) checkStep(path, id, step)
      }
    }
    const manifests = new Bun.Glob('.github/actions/**/action.{yml,yaml}').scanSync('.')
    for (const file of manifests) actions.add(file.slice(0, file.lastIndexOf('/')))
    for (const dir of actions) {
      const file = ['action.yml', 'action.yaml'].map((name) => `${dir}/${name}`)
      const path = (await Bun.file(file[0]).exists()) ? file[0] : file[1]
      const action = parse(await readFile(path, 'utf8')) as {
        runs: { using: string; steps?: Step[] }
      }
      for (const step of action.runs.steps ?? []) checkStep(path, 'composite', step)
    }
    return {
      violations,
      notes: [
        `${workflows.length} workflows, ${actions.size} local actions, ${uses} uses references`,
      ],
    }
  },
} satisfies Gate
