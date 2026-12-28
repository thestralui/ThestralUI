import { join } from 'node:path'
import { templates } from '../../code/core/create-thestralui/src/templates'
import { workspaceManifests } from '../../code/core/create-thestralui/src/helpers/cloneStarter'
import { starterMap } from './starter-map'

// The checkout follows the current tree. Released bundles must keep using the
// paths at their releaseSourceCommit, including for old sparse checkouts.
const map = starterMap(join(import.meta.dir, '../..'))
for (const template of templates) {
  const { dir, workspaceDirs, patches } = map.templates[template.value]
  template.repo.dir = dir
  Object.assign(template, { workspaceDirs, patches })
}
for (const name of Object.keys(workspaceManifests)) delete workspaceManifests[name]
Object.assign(workspaceManifests, map.manifests)
await import('../../code/core/create-thestralui/src/index')
