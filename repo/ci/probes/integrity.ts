import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import type { Violation } from '../../scripts/lib/exceptions'

// Git status includes tracked files inside otherwise ignored directories. Walking its
// ignored inventory also covers empty private files, which git grep cannot report.
export function sourceFiles(root: string): string[] {
  if (!existsSync(join(root, '.git'))) {
    return execFileSync(
      'rg',
      ['--files', '--hidden', '--no-require-git', '-0', '-g', '!.git'],
      {
        cwd: root,
        encoding: 'utf8',
        maxBuffer: 32 * 1024 * 1024,
      }
    )
      .split('\0')
      .filter(Boolean)
      .sort()
  }
  const status = execFileSync(
    'git',
    [
      '--no-optional-locks',
      'status',
      '--porcelain=v1',
      '-z',
      '--ignored=matching',
      '--untracked-files=all',
      '--no-renames',
    ],
    { cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }
  )
  const ignored = new Set(
    status
      .split('\0')
      .filter((row) => row.startsWith('!! '))
      .map((row) => row.slice(3).replace(/\/$/, ''))
  )
  const files: string[] = []
  function walk(dir: string) {
    for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
      const path = join(dir, entry.name)
      if (entry.name === '.git' || ignored.has(path)) continue
      if (entry.isDirectory()) walk(path)
      else if (entry.isFile() || entry.isSymbolicLink()) files.push(path)
    }
  }
  walk('')
  return files.sort()
}

const rules: Record<string, RegExp> = {
  'private-key': /-----BEGIN[ A-Z0-9_-]{0,100}PRIVATE KEY(?: BLOCK)?-----/g,
  github: /\b(?:gh[pousr]_[A-Za-z0-9_]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/g,
  openai: /\bsk-(?:proj-)?[A-Za-z0-9_-]{36,}\b/g,
  'aws-id': /\b(?:A3T[A-Z0-9]|AKIA|ASIA|ABIA|ACCA)[A-Z0-9]{16}\b/g,
  'aws-secret': /\baws.{0,20}?(?:secret|private).{0,20}?['"][A-Za-z0-9/+]{40}['"]/gi,
  jwt: /\bey[A-Za-z0-9_-]{17,}\.[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{10,}/g,
  npm: /\bnpm_[A-Za-z0-9]{36}\b/g,
  gitlab: /\bglpat-[A-Za-z0-9_-]{20,}\b/g,
  slack: /\bxox[abposr]-[0-9A-Za-z-]{10,}/g,
  'slack-webhook': /\bhooks\.slack\.com\/(?:services|workflows)\/[A-Za-z0-9/+=_-]{43,}/g,
  stripe: /\b[sr]k_(?:live|test)_[0-9A-Za-z]{24,}\b/g,
  google: /\bAIza[0-9A-Za-z_-]{35}\b/g,
  pypi: /\bpypi-AgEIcHlwaS5vcmc[A-Za-z0-9_-]{50,}/g,
  sendgrid: /\bSG\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}\b/g,
  docker: /\bdckr_pat_[A-Za-z0-9_-]{27,}/g,
  shopify: /\bshp(?:at|ca|pa|ss)_[a-fA-F0-9]{32}\b/g,
  huggingface: /\bhf_[A-Za-z0-9]{34,}\b/g,
  'npm-auth': /_authToken\s*=\s*["']?(?!\$\{)[^\s'"$]{8,}/gi,
}
const assignment =
  /(?:api[_-]?key|secret|token|passw(?:or)?d|client[_-]?secret|access[_-]?key)["']?\s*[:=]\s*["']([A-Za-z0-9_+/=-]{20,})["']/gi

function entropy(value: string) {
  const counts = new Map<string, number>()
  for (const char of value) counts.set(char, (counts.get(char) ?? 0) + 1)
  let bits = 0
  for (const count of counts.values()) {
    const p = count / value.length
    bits -= p * Math.log2(p)
  }
  return bits
}

export function inspectSecrets(path: string, text: string): Violation[] {
  const findings: Violation[] = []
  if (/(?:^|\/)(?:\.env[^/]*|id_rsa|id_ed25519|[^/]+\.p12)$/i.test(path)) {
    findings.push({ path, rule: 'private-file', snippet: path })
  }
  function report(rule: string, match: RegExpExecArray) {
    findings.push({
      path,
      rule: 'secret-' + rule,
      snippet: createHash('sha256').update(match[0]).digest('hex'),
      line: text.slice(0, match.index).split('\n').length,
      message: 'Credential-shaped value (redacted)',
    })
  }
  for (const [rule, pattern] of Object.entries(rules)) {
    for (const match of text.matchAll(pattern)) report(rule, match)
  }
  for (const match of text.matchAll(assignment)) {
    if (entropy(match[1]!) >= 3.5) report('entropy', match)
  }
  return findings
}
