import { checkNativeControls } from './architecture/nativeControls'
import { checkBoundaries } from './architecture/boundaries'
import { checkCycles } from './architecture/cycles'
import { checkOwnership } from './architecture/ownership'
import { checkPlatform } from './architecture/platform'
import { loadProject } from './architecture/project'
import { checkRsc } from './architecture/rsc'
import type { Gate } from './run'

export default {
  name: 'architecture',
  description:
    'Enforce workspace ownership, renderer, import graph and React server component boundaries.',
  async run(root = process.cwd()) {
    const project = loadProject(root)
    const findings = [
      checkOwnership,
      checkPlatform,
      checkBoundaries,
      checkCycles,
      checkRsc,
      checkNativeControls,
    ].flatMap((check) => check(project))
    return {
      violations: findings.map(({ id: rule, path, detail: snippet, line }) => ({
        rule,
        path,
        snippet,
        line,
      })),
      notes: [
        `Scanned ${project.files.length} source modules in ${project.packages.length} workspaces.`,
      ],
    }
  },
} satisfies Gate
