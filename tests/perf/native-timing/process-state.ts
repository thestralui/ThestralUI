import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

export function contenders(processes: string, emulatorPid?: number) {
  const rows = processes
    .trim()
    .split(/\n/)
    .map((line) => line.trim().match(/^(\d+)\s+(\d+)\s+(.+)$/))
    .filter((row) => row !== null)
  const parents = new Map(rows.map((row) => [+row[1], +row[2]]))
  const owned = (pid: number) => {
    while (pid > 1) {
      if (pid === emulatorPid) return true
      pid = parents.get(pid) ?? 0
    }
    return false
  }
  return rows
    .filter(
      (row) =>
        !owned(+row[1]) &&
        /(?:^|[\/\s])(?:qemu-system-\S+|VirtualBoxVM|VBoxHeadless|vmware-vmx|Virtualization\.VirtualMachine|com\.apple\.Virtualization\.VirtualMachine|vfkit|krunkit|Simulator|SimulatorTrampoline|launchd_sim|emulator|xcodebuild|swift-frontend|ninja|clang\+\+)(?:\s|$)|org\.gradle\.launcher\.daemon\.bootstrap\.GradleDaemon|GradleWorkerMain|org\.jetbrains\.kotlin\.daemon\.KotlinCompileDaemon|(?:^|\s)(?:[^\s]*\/)?(?:bun|npm|yarn|pnpm) (?:run )?(?:build(?::[\w-]+)?|typecheck)(?:\s|$)|(?:^|\/)(?:webpack(?:-cli)?|tsc)(?:\.js)?(?:\s|$)/.test(
          row[3]
        )
    )
    .map((row) => 'pid ' + row[1])
}

export function groupLeftovers(ps: string, leader: number) {
  return ps
    .trim()
    .split(/\n/)
    .map((l) => l.trim().match(/^(\d+)\s+(\d+)\s+(.+)$/))
    .filter((m) => m && +m[2] === leader && +m[1] !== leader && !/(?:^|\/)ps$/.test(m[3]))
    .map((m) => Number(m![1]))
}

// The runner invokes this installed copy to keep host arguments outside the job.
if (import.meta.main) {
  const [query, target] = process.argv.slice(2)
  assert.ok(/^\d{1,10}$/.test(target ?? ''))
  const rows = readFileSync(0, 'utf8')
  assert.ok(
    rows.trim() &&
      rows
        .trim()
        .split('\n')
        .every((row) => /^\s*\d+\s+\d+\s+.+$/.test(row))
  )
  assert.ok(query === 'contenders' || query === 'leftovers')
  const ids =
    query === 'contenders'
      ? contenders(rows, Number(target)).map((row) => Number(row.slice(4)))
      : groupLeftovers(rows, Number(target))
  console.log(JSON.stringify(ids))
}
